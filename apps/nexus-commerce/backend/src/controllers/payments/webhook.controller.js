// apps/nexus-commerce/backend/src/controllers/payments/webhook.controller.js

import { PaymentGatewayFactory } from "#gateways/PaymentGatewayFactory.js";
import { Order, WebhookEvent, PaymentTransaction } from "#models/index.js";
import {
  commitInventoryDeduction,
  releaseInventoryHold,
} from "#services/inventoryLockService.js";
import { transitionOrderStatus } from "#services/orderFSMService.js";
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

  await WebhookEvent.create({
    eventId: event.id,
    gateway: "stripe",
    eventType: event.type,
    payload: event.data?.object || event.data,
  });

  // 2. Event: Payment Succeeded
  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object;
    const { orderId, orderNumber } = paymentIntent.metadata || {};

    // ⚡ Synthetic test events (like `stripe trigger`) have metadata: {} and no
    // orderId. Return 200 so Stripe marks the delivery as success and stops
    // retrying — we don't want to process them.
    if (!orderId) {
      logger.info({
        msg: "Stripe payment_intent.succeeded ignored — no orderId in metadata (likely a test trigger)",
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      });
      return res.status(200).json({ received: true, ignored: "no orderId" });
    }

    const existingOrder = await Order.findById(orderId);
    if (!existingOrder) {
      // Return 200 so Stripe stops retrying — the order legitimately doesn't exist.
      // If this happens on a real payment, we want to know via the log, not via
      // infinite retries.
      logger.warn({
        msg: "Stripe payment_intent.succeeded — order not found",
        orderId,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      });
      return res
        .status(200)
        .json({ received: true, ignored: "order not found" });
    }

    if (existingOrder.paymentStatus === "paid") {
      logger.info({
        msg: "Order already confirmed via direct confirm; webhook deduplicated",
        orderNumber: existingOrder.orderNumber,
        paymentIntentId: paymentIntent.id,
      });

      // Ensure transaction record is upserted idempotently
      await PaymentTransaction.findOneAndUpdate(
        { gatewayTransactionId: paymentIntent.id },
        {
          $setOnInsert: {
            orderId: existingOrder._id,
            orderNumber: orderNumber || existingOrder.orderNumber,
            gateway: "stripe",
            amount: existingOrder.pricing.total,
            currency: existingOrder.pricing.currency,
            status: "success",
            rawGatewayResponse: paymentIntent,
          },
        },
        { upsert: true, returnDocument: "after" },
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
          note: `Payment authorized via Stripe (${paymentIntent.id})`,
          triggeredBy: "stripe_webhook",
        });
      } else {
        order.timeline.push({
          status: "PAID",
          note: `Payment authorized via Stripe (${paymentIntent.id})`,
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
        { gatewayTransactionId: paymentIntent.id },
        {
          $setOnInsert: {
            orderId: order._id,
            orderNumber: orderNumber || order.orderNumber,
            gateway: "stripe",
            amount: order.pricing.total,
            currency: order.pricing.currency,
            status: "success",
            rawGatewayResponse: paymentIntent,
          },
        },
        { upsert: true, returnDocument: "after" },
      );

      logger.info({
        msg: "💳 Stripe payment processed & stock deducted atomically via webhook",
        orderNumber: order.orderNumber,
        paymentIntentId: paymentIntent.id,
      });
    }
  }

  // 3. Event: Payment Failed
  if (event.type === "payment_intent.payment_failed") {
    const paymentIntent = event.data.object;
    const { orderId } = paymentIntent.metadata || {};

    const order = await Order.findById(orderId);
    if (order && order.paymentStatus !== "paid") {
      order.paymentStatus = "failed";
      order.timeline.push({
        status: "PAYMENT_FAILED",
        note: `Stripe payment declined: ${paymentIntent.last_payment_error?.message || "Card authentication failed"}`,
        timestamp: new Date(),
        triggeredBy: "stripe_webhook",
      });
      await order.save();

      await releaseInventoryHold(order._id.toString(), order.cartId);

      logger.warn({
        msg: "🚨 Stripe payment failed; inventory holds released",
        orderNumber: order.orderNumber,
      });
    }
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
