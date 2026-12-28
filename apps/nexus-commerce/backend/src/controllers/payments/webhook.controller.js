// apps/nexus-commerce/backend/src/controllers/payments/webhook.controller.js

import { PaymentGatewayFactory } from "#gateways/PaymentGatewayFactory.js";
import {
  Order,
  PendingCheckout,
  WebhookEvent,
  PaymentTransaction,
} from "#models/index.js";
import {
  commitInventoryDeduction,
  releaseInventoryHold,
} from "#services/inventoryLockService.js";
import { transitionOrderStatus } from "#services/orderFSMService.js";
import { finalizePendingCheckout } from "#services/pendingCheckoutService.js";
import {
  broadcastNewOrder,
  broadcastOrderStatusUpdate,
} from "#websockets/wsBroadcaster.js";
import { waitUntil } from "@vercel/functions";
import { enqueueJob, JOB_TYPES } from "#services/jobQueue.js";
import { logger } from "#config/logger.js";

/**
 * Inbound Stripe Webhook Listener
 * POST /api/v1/payments/stripe/webhook
 */
export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const gateway = PaymentGatewayFactory.getAdapter("stripe");

  let event;
  try {
    event = await gateway.verifyWebhook(req.body, sig);
  } catch (err) {
    logger.error({
      msg: "Stripe HMAC signature validation failed",
      error: err.message,
    });
    return res.status(400).send(`Webhook Signature Error: ${err.message}`);
  }

  // 1. Idempotency Deduplication Gate (Prevents processing the same Stripe event twice)
  const existing = await WebhookEvent.findOne({ eventId: event.id });
  if (existing) {
    logger.info({ msg: "Stripe webhook duplicate ignored", eventId: event.id });
    return res.status(200).json({ received: true, deduplicated: true });
  }

  const webhookEvent = await WebhookEvent.create({
    eventId: event.id,
    gateway: "stripe",
    eventType: event.type,
    payload: event.data?.object || event.data,
  });

  // 2. Acknowledge Secondary PaymentIntent Events (Handled via checkout.session.completed)
  if (event.type === "payment_intent.succeeded") {
    logger.info({
      msg: "Stripe payment_intent.succeeded acknowledged — handled via checkout.session.completed",
      eventId: event.id,
      paymentIntentId: event.data?.object?.id,
    });
    await WebhookEvent.updateOne(
      { _id: webhookEvent._id },
      { $set: { processed: true } },
    );
    return res.status(200).json({
      received: true,
      handledVia: "checkout.session.completed",
    });
  }

  // 3. Event: Checkout Session Completed
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { pendingCheckoutId, orderId, orderNumber } = session.metadata || {};
    const transactionId =
      (typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id) || session.id;

    // New deferred flow: create the real paid & confirmed Order from PendingCheckout
    if (pendingCheckoutId) {
      const { order: finalizedOrder, created } = await finalizePendingCheckout({
        pendingCheckoutId,
        stripeSessionId: session.id,
        gateway: "stripe",
        transactionId,
        rawGatewayResponse: session,
        note: `Payment received via Stripe Checkout (${session.id})`,
        triggeredBy: "stripe_webhook",
      });

      await WebhookEvent.updateOne(
        { _id: webhookEvent._id },
        { $set: { processed: true } },
      );

      if (finalizedOrder) {
        logger.info({
          msg: created
            ? "💳 Stripe Checkout Session completed & Order created via webhook"
            : "Order already finalized via direct confirm; Stripe webhook deduplicated",
          orderNumber: finalizedOrder.orderNumber,
          sessionId: session.id,
        });
      }

      return res.status(200).json({
        received: true,
        ...(finalizedOrder ? { orderNumber: finalizedOrder.orderNumber } : {}),
        alreadyConfirmed: !created,
      });
    }

    // Synthetic test events may have empty metadata. Return 200 to stop retries.
    if (!orderId) {
      logger.info({
        msg: "Stripe checkout.session.completed ignored — no orderId in metadata",
        sessionId: session.id,
      });
      await WebhookEvent.updateOne(
        { _id: webhookEvent._id },
        { $set: { processed: true } },
      );
      return res.status(200).json({ received: true, ignored: "no orderId" });
    }

    const existingOrder = await Order.findById(orderId);
    if (!existingOrder) {
      logger.warn({
        msg: "Stripe checkout.session.completed — order not found",
        orderId,
        sessionId: session.id,
      });
      await WebhookEvent.updateOne(
        { _id: webhookEvent._id },
        { $set: { processed: true } },
      );
      return res
        .status(200)
        .json({ received: true, ignored: "order not found" });
    }

    if (existingOrder.paymentStatus === "paid") {
      logger.info({
        msg: "Order already confirmed; Stripe webhook deduplicated",
        orderNumber: existingOrder.orderNumber,
        sessionId: session.id,
      });

      await PaymentTransaction.findOneAndUpdate(
        { gatewayTransactionId: transactionId },
        {
          $setOnInsert: {
            orderId: existingOrder._id,
            orderNumber: orderNumber || existingOrder.orderNumber,
            gateway: "stripe",
            amount: existingOrder.pricing.total,
            currency: existingOrder.pricing.currency,
            status: "success",
            rawGatewayResponse: session,
          },
        },
        { upsert: true, returnDocument: "after" },
      );

      await WebhookEvent.updateOne(
        { _id: webhookEvent._id },
        { $set: { processed: true } },
      );

      return res.status(200).json({ received: true, alreadyConfirmed: true });
    }

    // Atomic compare-and-swap if webhook arrives first
    const order = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid" } },
      { returnDocument: "after" },
    );

    if (order) {
      if (order.fulfillmentStatus === "unfulfilled") {
        await transitionOrderStatus({
          orderId: order._id,
          targetStatus: "confirmed",
          note: `Payment received via Stripe Checkout (${session.id})`,
          triggeredBy: "stripe_webhook",
        });
      } else {
        order.timeline.push({
          status: "PAID",
          note: `Payment received via Stripe Checkout (${session.id})`,
          timestamp: new Date(),
          triggeredBy: "stripe_webhook",
        });
        await order.save();

        broadcastOrderStatusUpdate(
          order._id,
          order.fulfillmentStatus,
          order.timeline,
          order.paymentStatus,
        );
      }

      // Deduct warehouse stock and clean hold records atomically
      await commitInventoryDeduction(order.items, order.cartId);

      // Broadcast live order & send SMTP receipt once webhook confirms payment first
      await broadcastNewOrder(order);
      waitUntil(
        enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order).catch((err) =>
          logger.error({
            msg: "Order receipt send failed",
            error: err.message,
          }),
        ),
      );

      await PaymentTransaction.findOneAndUpdate(
        { gatewayTransactionId: transactionId },
        {
          $setOnInsert: {
            orderId: order._id,
            orderNumber: orderNumber || order.orderNumber,
            gateway: "stripe",
            amount: order.pricing.total,
            currency: order.pricing.currency,
            status: "success",
            rawGatewayResponse: session,
          },
        },
        { upsert: true, returnDocument: "after" },
      );

      logger.info({
        msg: "💳 Stripe Checkout Session completed & stock deducted atomically via webhook",
        orderNumber: order.orderNumber,
        sessionId: session.id,
      });
    }

    await WebhookEvent.updateOne(
      { _id: webhookEvent._id },
      { $set: { processed: true } },
    );
  }

  // 4. Events: Checkout Session Expired or Async Payment Failed
  if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const session = event.data.object;
    const { pendingCheckoutId, orderId } = session.metadata || {};

    if (pendingCheckoutId) {
      const pending = await PendingCheckout.findOneAndUpdate(
        { _id: pendingCheckoutId, status: "pending" },
        { $set: { status: "expired" } },
        { returnDocument: "after" },
      );

      if (pending) {
        const holdSessionId =
          pending.guestSessionId ||
          pending.userId?.toString() ||
          pending._id.toString();
        await releaseInventoryHold(holdSessionId, pending.cartId);

        logger.warn({
          msg: "🚨 Pending Stripe Checkout expired/failed; inventory holds released (no Order created)",
          eventType: event.type,
          orderNumber: pending.orderNumber,
          sessionId: session.id,
        });
      }
    } else if (orderId) {
      const order = await Order.findById(orderId);
      if (order && order.paymentStatus !== "paid") {
        const failureReason =
          event.type === "checkout.session.expired"
            ? "Stripe Checkout Session expired before payment completed."
            : "Stripe async payment failed.";

        order.paymentStatus = "failed";
        order.timeline.push({
          status: "PAYMENT_FAILED",
          note: `${failureReason} (${session.id})`,
          timestamp: new Date(),
          triggeredBy: "stripe_webhook",
        });
        await order.save();

        if (order.fulfillmentStatus === "unfulfilled") {
          await transitionOrderStatus({
            orderId: order._id,
            targetStatus: "cancelled",
            note: failureReason,
            triggeredBy: "stripe_webhook",
          });
        } else {
          broadcastOrderStatusUpdate(
            order._id,
            order.fulfillmentStatus,
            order.timeline,
            order.paymentStatus,
          );
        }

        await releaseInventoryHold(order._id.toString(), order.cartId);

        logger.warn({
          msg: "🚨 Stripe Checkout Session failed/expired; inventory holds released",
          eventType: event.type,
          orderNumber: order.orderNumber,
          sessionId: session.id,
        });
      }
    }

    await WebhookEvent.updateOne(
      { _id: webhookEvent._id },
      { $set: { processed: true } },
    );
  }

  return res.status(200).json({ received: true });
};

/**
 * Inbound JazzCash IPN Callback Listener
 * POST /api/v1/payments/jazzcash/callback
 */
export const handleJazzCashCallback = async (req, res) => {
  const gateway = PaymentGatewayFactory.getAdapter("jazzcash");
  const verification = await gateway.verifyWebhook(req.body);

  if (!verification.isAuthentic) {
    logger.warn({
      msg: "🚨 JazzCash callback authenticity verification failed",
    });
    return res
      .status(400)
      .json({ success: false, message: "Invalid signature hash" });
  }

  const eventId = `JC_${verification.transactionId || req.body.pp_TxnRefNo || Date.now()}`;

  const existing = await WebhookEvent.findOne({ eventId });
  if (existing) {
    logger.info({ msg: "JazzCash callback duplicate ignored", eventId });
    return res.status(200).json({ success: true, deduplicated: true });
  }

  await WebhookEvent.create({
    eventId,
    gateway: "jazzcash",
    eventType: verification.isPaid ? "payment.success" : "payment.failed",
    payload: req.body,
  });

  if (verification.isPaid) {
    const existingOrder = await Order.findOne({
      orderNumber: verification.orderNumber,
    });

    if (existingOrder?.paymentStatus === "paid") {
      return res.status(200).json({ success: true, alreadyConfirmed: true });
    }

    const order = await Order.findOneAndUpdate(
      { orderNumber: verification.orderNumber, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid" } },
      { returnDocument: "after" },
    );

    if (order) {
      if (order.fulfillmentStatus === "unfulfilled") {
        await transitionOrderStatus({
          orderId: order._id,
          targetStatus: "confirmed",
          note: `Payment verified via JazzCash IPN (${verification.transactionId})`,
          triggeredBy: "jazzcash_ipn",
        });
      } else {
        order.timeline.push({
          status: "PAID",
          note: `Payment verified via JazzCash IPN (${verification.transactionId})`,
          timestamp: new Date(),
          triggeredBy: "jazzcash_ipn",
        });
        await order.save();

        broadcastOrderStatusUpdate(
          order._id,
          order.fulfillmentStatus,
          order.timeline,
          order.paymentStatus,
        );
      }

      await commitInventoryDeduction(order.items, order.cartId);

      // Broadcast live order & send SMTP receipt once IPN confirms payment first
      await broadcastNewOrder(order);
      waitUntil(
        enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order).catch((err) =>
          logger.error({
            msg: "Order receipt send failed",
            error: err.message,
          }),
        ),
      );

      await PaymentTransaction.findOneAndUpdate(
        { gatewayTransactionId: verification.transactionId },
        {
          $setOnInsert: {
            orderId: order._id,
            orderNumber: order.orderNumber,
            gateway: "jazzcash",
            amount: order.pricing.total,
            currency: order.pricing.currency,
            status: "success",
            rawGatewayResponse: req.body,
          },
        },
        { upsert: true, returnDocument: "after" },
      );

      logger.info({
        msg: "💳 JazzCash payment verified & settled",
        orderNumber: order.orderNumber,
        transactionId: verification.transactionId,
      });
    }
  }

  return res.status(200).json({ success: true });
};

/**
 * Inbound Easypaisa IPN Callback Listener
 * POST /api/v1/payments/easypaisa/callback
 */
export const handleEasypaisaCallback = async (req, res) => {
  const gateway = PaymentGatewayFactory.getAdapter("easypaisa");
  const verification = await gateway.verifyWebhook(req.body);

  if (!verification.isAuthentic) {
    logger.warn({ msg: "🚨 Easypaisa callback checksum verification failed" });
    return res
      .status(400)
      .json({ success: false, message: "Invalid checksum" });
  }

  const eventId = `EP_${verification.transactionId || req.body.orderRefNum || Date.now()}`;

  const existing = await WebhookEvent.findOne({ eventId });
  if (existing) {
    logger.info({ msg: "Easypaisa callback duplicate ignored", eventId });
    return res.status(200).json({ success: true, deduplicated: true });
  }

  await WebhookEvent.create({
    eventId,
    gateway: "easypaisa",
    eventType: verification.isPaid ? "payment.success" : "payment.failed",
    payload: req.body,
  });

  if (verification.isPaid) {
    const existingOrder = await Order.findOne({
      orderNumber: verification.orderNumber,
    });

    if (existingOrder?.paymentStatus === "paid") {
      return res.status(200).json({ success: true, alreadyConfirmed: true });
    }

    const order = await Order.findOneAndUpdate(
      { orderNumber: verification.orderNumber, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid" } },
      { returnDocument: "after" },
    );

    if (order) {
      if (order.fulfillmentStatus === "unfulfilled") {
        await transitionOrderStatus({
          orderId: order._id,
          targetStatus: "confirmed",
          note: `Payment verified via Easypaisa IPN (${verification.transactionId})`,
          triggeredBy: "easypaisa_ipn",
        });
      } else {
        order.timeline.push({
          status: "PAID",
          note: `Payment verified via Easypaisa IPN (${verification.transactionId})`,
          timestamp: new Date(),
          triggeredBy: "easypaisa_ipn",
        });
        await order.save();

        broadcastOrderStatusUpdate(
          order._id,
          order.fulfillmentStatus,
          order.timeline,
          order.paymentStatus,
        );
      }

      await commitInventoryDeduction(order.items, order.cartId);

      // Broadcast live order & send SMTP receipt once IPN confirms payment first
      await broadcastNewOrder(order);
      waitUntil(
        enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order).catch((err) =>
          logger.error({
            msg: "Order receipt send failed",
            error: err.message,
          }),
        ),
      );

      await PaymentTransaction.findOneAndUpdate(
        { gatewayTransactionId: verification.transactionId },
        {
          $setOnInsert: {
            orderId: order._id,
            orderNumber: order.orderNumber,
            gateway: "easypaisa",
            amount: order.pricing.total,
            currency: order.pricing.currency,
            status: "success",
            rawGatewayResponse: req.body,
          },
        },
        { upsert: true, returnDocument: "after" },
      );

      logger.info({
        msg: "💳 Easypaisa payment verified & settled",
        orderNumber: order.orderNumber,
        transactionId: verification.transactionId,
      });
    }
  }

  return res.status(200).json({ success: true });
};
