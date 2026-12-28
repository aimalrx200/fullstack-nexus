// apps/nexus-commerce/backend/src/controllers/payments/payment.controller.js

import Stripe from "stripe";
import { Order, PaymentTransaction } from "#models/index.js";
import { asyncHandler } from "#utils/asyncHandler.js";
import { PaymentGatewayFactory } from "#gateways/PaymentGatewayFactory.js";
import { setIdempotencyRecord } from "#utils/idempotencyStore.js";
import { commitInventoryDeduction } from "#services/inventoryLockService.js";
import { transitionOrderStatus } from "#services/orderFSMService.js";
import {
  broadcastNewOrder,
  broadcastOrderStatusUpdate,
} from "#websockets/wsBroadcaster.js";
import { waitUntil } from "@vercel/functions";
import { enqueueJob, JOB_TYPES } from "#services/jobQueue.js";
import env from "#config/env.js";
import { logger } from "#config/logger.js";

const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  typescript: false,
});

const isOrderPaymentOwner = (req, order) => {
  if (order.userId) {
    return Boolean(req.user?.id && req.user.id === order.userId.toString());
  }

  const reqGuestId = req.headers["x-guest-session-id"];
  const reqEmail = (req.body.email || req.headers["x-customer-email"] || "")
    .toLowerCase()
    .trim();

  const isGuestSessionMatch = Boolean(
    reqGuestId && order.guestSessionId && order.guestSessionId === reqGuestId,
  );
  const isGuestEmailMatch = Boolean(
    reqEmail && reqEmail === order.customerEmail?.toLowerCase().trim(),
  );

  return isGuestSessionMatch || isGuestEmailMatch;
};

export const retryPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentMethod, mobileNumber, idempotencyKey } = req.body;

  const order = await Order.findById(orderId);
  if (!order)
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });

  if (order.paymentStatus === "paid") {
    return res
      .status(400)
      .json({ success: false, message: "This order has already been paid." });
  }

  order.paymentMethod = paymentMethod;
  await order.save();

  const gateway = PaymentGatewayFactory.getAdapter(paymentMethod);
  const paymentResult = await gateway.initiatePayment({
    order,
    mobileNumber,
    idempotencyKey,
  });

  const responsePayload = {
    success: true,
    message: `Payment initiated via ${paymentMethod.toUpperCase()}`,
    orderNumber: order.orderNumber,
    payment: paymentResult,
  };

  if (idempotencyKey) {
    await setIdempotencyRecord(idempotencyKey, responsePayload);
  }

  return res.status(200).json(responsePayload);
});

export const processRefund = asyncHandler(async (req, res) => {
  const { orderId, transactionId, amount, reason } = req.body;

  const order = await Order.findById(orderId);
  if (!order)
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });

  const gateway = PaymentGatewayFactory.getAdapter(order.paymentMethod);
  const refundResult = await gateway.processRefund(
    transactionId,
    amount,
    reason,
  );

  order.paymentStatus = "refunded";
  order.timeline.push({
    status: "Refund Processed",
    note: `Refund of ${order.pricing.currency === "PKR" ? "Rs " + amount : "$" + amount} processed. Reason: ${reason}`,
    triggeredBy: req.user?.name || "merchant_admin",
  });
  await order.save();

  await PaymentTransaction.findOneAndUpdate(
    { gatewayTransactionId: refundResult.refundId || `REF_${Date.now()}` },
    {
      $setOnInsert: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        gateway: order.paymentMethod,
        amount,
        currency: order.pricing.currency,
        status: "refunded",
        rawGatewayResponse: refundResult,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  return res.status(200).json({
    success: true,
    message: "Refund processed successfully.",
    refund: refundResult,
  });
});

/**
 * Server-Side Paginated Payment Transaction Ledger
 */
export const getTransactionHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const { gateway, status, search } = req.query;
  const query = {};

  if (gateway && gateway !== "ALL") query.gateway = gateway;
  if (status && status !== "ALL") query.status = status;
  if (search && search.trim()) {
    query.$or = [
      { orderNumber: { $regex: search.trim(), $options: "i" } },
      { gatewayTransactionId: { $regex: search.trim(), $options: "i" } },
    ];
  }

  const [transactions, totalCount] = await Promise.all([
    PaymentTransaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PaymentTransaction.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    transactions,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    },
  });
});

/**
 * Direct Client Stripe Payment Confirmation
 * POST /api/v1/payments/confirm-stripe
 */
export const confirmStripePayment = asyncHandler(async (req, res) => {
  const { orderId, paymentIntentId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });
  }

  if (!isOrderPaymentOwner(req, order)) {
    return res.status(403).json({
      success: false,
      message: "Not authorized to confirm this order's payment.",
    });
  }

  if (order.paymentStatus === "paid") {
    return res.status(200).json({
      success: true,
      message: "Order has already been verified and paid.",
      order,
    });
  }

  // 1. Verify PaymentIntent with Stripe API
  const usingRealStripe =
    env.STRIPE_SECRET_KEY &&
    env.STRIPE_SECRET_KEY !== "sk_test_placeholder_key";

  let paymentIntentData = { id: paymentIntentId || `pi_mock_${Date.now()}` };

  if (usingRealStripe) {
    if (!paymentIntentId || paymentIntentId.startsWith("pi_mock_")) {
      return res.status(400).json({
        success: false,
        message: "A valid Stripe PaymentIntent is required.",
      });
    }
    try {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status !== "succeeded") {
        return res.status(400).json({
          success: false,
          message: `Payment status is ${intent.status}. Not authorized.`,
        });
      }
      paymentIntentData = intent;
    } catch (err) {
      logger.error({ msg: "Stripe retrieve failed", error: err.message });
      return res.status(400).json({
        success: false,
        message: "Unable to verify payment with Stripe.",
      });
    }
  }

  // 2. ATOMIC UPDATE: Persist paymentStatus: 'paid' directly to MongoDB
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: "paid" } },
    {
      $set: { paymentStatus: "paid" },
      $push: {
        timeline: {
          status: "CONFIRMED",
          note: `Payment verified via Stripe (${paymentIntentData.id})`,
          timestamp: new Date(),
          triggeredBy: "stripe_direct_confirm",
        },
      },
    },
    { returnDocument: "after" },
  );

  const activeOrder = updatedOrder || order;

  if (activeOrder.fulfillmentStatus === "unfulfilled") {
    await transitionOrderStatus({
      orderId: activeOrder._id,
      targetStatus: "confirmed",
      note: `Payment verified via Stripe (${paymentIntentData.id})`,
      triggeredBy: "stripe_direct_confirm",
    });
  }

  broadcastOrderStatusUpdate(
    activeOrder._id,
    "confirmed",
    activeOrder.timeline,
    "paid",
  );

  // 3. Atomically commit physical warehouse inventory deduction
  await commitInventoryDeduction(activeOrder.items, activeOrder.cartId);

  // 4. Broadcast live order & send SMTP receipt strictly once after confirmation
  if (updatedOrder) {
    await broadcastNewOrder(activeOrder);

    waitUntil(
      enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, activeOrder).catch((err) =>
        logger.error({ msg: "Order receipt send failed", error: err.message }),
      ),
    );
  }

  // 5. Record transaction in database ledger with IDEMPOTENT UPSERT
  await PaymentTransaction.findOneAndUpdate(
    { gatewayTransactionId: paymentIntentData.id },
    {
      $setOnInsert: {
        orderId: activeOrder._id,
        orderNumber: activeOrder.orderNumber,
        gateway: "stripe",
        amount: activeOrder.pricing.total,
        currency: activeOrder.pricing.currency,
        status: "success",
        rawGatewayResponse: paymentIntentData,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  logger.info({
    msg: "💳 Stripe payment verified & warehouse stock committed atomically",
    orderNumber: activeOrder.orderNumber,
    paymentIntentId: paymentIntentData.id,
  });

  return res.status(200).json({
    success: true,
    message: "Stripe payment verified successfully.",
    order: activeOrder,
  });
});

/**
 * Authorize simulated JazzCash / Easypaisa mobile wallet payments
 * POST /api/v1/payments/authorize-wallet
 */
export const authorizeWalletPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentMethod, mobileNumber, mpin } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });
  }

  if (!isOrderPaymentOwner(req, order)) {
    return res.status(403).json({
      success: false,
      message: "Not authorized to confirm this order's payment.",
    });
  }

  if (order.paymentStatus === "paid") {
    return res.status(200).json({
      success: true,
      message: "Order has already been paid.",
      order,
    });
  }

  const cleanGateway = paymentMethod?.toLowerCase() || order.paymentMethod;
  if (cleanGateway !== "jazzcash" && cleanGateway !== "easypaisa") {
    return res.status(400).json({
      success: false,
      message: "Invalid mobile wallet gateway specified.",
    });
  }

  const txnPrefix = cleanGateway === "jazzcash" ? "JC_TXN" : "EP_TXN";
  const gatewayTxnId = `${txnPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  // ATOMIC UPDATE: Persist paymentStatus: 'paid' directly to MongoDB
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: "paid" } },
    {
      $set: { paymentStatus: "paid", paymentMethod: cleanGateway },
      $push: {
        timeline: {
          status: "CONFIRMED",
          note: `Payment authorized via ${cleanGateway.toUpperCase()} Mobile Wallet (${mobileNumber || order.customerPhone})`,
          timestamp: new Date(),
          triggeredBy: `${cleanGateway}_wallet_approval`,
        },
      },
    },
    { returnDocument: "after" },
  );

  const activeOrder = updatedOrder || order;

  if (activeOrder.fulfillmentStatus === "unfulfilled") {
    await transitionOrderStatus({
      orderId: activeOrder._id,
      targetStatus: "confirmed",
      note: `Payment authorized via ${cleanGateway.toUpperCase()} Mobile Wallet (${mobileNumber || activeOrder.customerPhone})`,
      triggeredBy: `${cleanGateway}_wallet_approval`,
    });
  }

  broadcastOrderStatusUpdate(
    activeOrder._id,
    "confirmed",
    activeOrder.timeline,
    "paid",
  );

  // Atomically commit warehouse inventory
  await commitInventoryDeduction(activeOrder.items, activeOrder.cartId);

  // Broadcast live order & send SMTP receipt strictly once after MPIN authorization
  if (updatedOrder) {
    await broadcastNewOrder(activeOrder);

    waitUntil(
      enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, activeOrder).catch((err) =>
        logger.error({ msg: "Order receipt send failed", error: err.message }),
      ),
    );
  }

  // Record transaction in ledger with IDEMPOTENT UPSERT
  await PaymentTransaction.findOneAndUpdate(
    { gatewayTransactionId: gatewayTxnId },
    {
      $setOnInsert: {
        orderId: activeOrder._id,
        orderNumber: activeOrder.orderNumber,
        gateway: cleanGateway,
        amount: activeOrder.pricing.total,
        currency: activeOrder.pricing.currency,
        status: "success",
        rawGatewayResponse: {
          type: "mobile_wallet_direct_debit",
          authorizedPhone: mobileNumber || activeOrder.customerPhone,
          simulatedMPIN: mpin ? "****" : "N/A",
          gatewayTxnId,
          settledAt: new Date().toISOString(),
        },
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  logger.info({
    msg: `📱 ${cleanGateway.toUpperCase()} mobile wallet payment authorized & confirmed`,
    orderNumber: activeOrder.orderNumber,
    transactionId: gatewayTxnId,
    amount: activeOrder.pricing.total,
  });

  return res.status(200).json({
    success: true,
    message: `${cleanGateway === "jazzcash" ? "JazzCash" : "Easypaisa"} payment approved successfully!`,
    order: activeOrder,
    transactionId: gatewayTxnId,
  });
});
