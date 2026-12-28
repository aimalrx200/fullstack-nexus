import {
  PendingCheckout,
  Order,
  Cart,
  Coupon,
  PaymentTransaction,
} from "#models/index.js";
import { commitInventoryDeduction } from "#services/inventoryLockService.js";
import { broadcastNewOrder } from "#websockets/wsBroadcaster.js";
import { waitUntil } from "@vercel/functions";
import { enqueueJob, JOB_TYPES } from "#services/jobQueue.js";
import { logger } from "#config/logger.js";

/**
 * Atomically converts a PendingCheckout into a real, paid & confirmed Order.
 * Safe against concurrent calls from both client confirmation and gateway webhooks.
 */
export const finalizePendingCheckout = async ({
  pendingCheckoutId,
  stripeSessionId = null,
  gateway,
  transactionId,
  rawGatewayResponse,
  note,
  triggeredBy,
}) => {
  const filter = pendingCheckoutId
    ? { _id: pendingCheckoutId, status: "pending" }
    : { stripeSessionId, status: "pending" };

  const claimed = await PendingCheckout.findOneAndUpdate(
    filter,
    { $set: { status: "completed" } },
    { returnDocument: "after" },
  );

  // Already finalized by a concurrent webhook/request — return the existing order
  if (!claimed) {
    const existingPending = pendingCheckoutId
      ? await PendingCheckout.findById(pendingCheckoutId)
      : await PendingCheckout.findOne({ stripeSessionId });

    if (existingPending?.orderId) {
      const existingOrder = await Order.findById(existingPending.orderId);
      if (existingOrder) {
        return { order: existingOrder, created: false };
      }
    }

    if (existingPending?.orderNumber) {
      const existingOrder = await Order.findOne({
        orderNumber: existingPending.orderNumber,
      });
      if (existingOrder) {
        return { order: existingOrder, created: false };
      }
    }

    return { order: null, created: false };
  }

  const order = await Order.create({
    orderNumber: claimed.orderNumber,
    userId: claimed.userId || null,
    guestSessionId: claimed.guestSessionId || null,
    cartId: claimed.cartId,
    customerEmail: claimed.customerEmail,
    customerPhone: claimed.customerPhone,
    items: claimed.items,
    shippingAddress: claimed.shippingAddress,
    pricing: claimed.pricing,
    paymentMethod: gateway || claimed.paymentMethod,
    paymentStatus: "paid",
    fulfillmentStatus: "confirmed",
    timeline: [
      {
        status: "CONFIRMED",
        note,
        timestamp: new Date(),
        triggeredBy,
      },
    ],
  });

  await PendingCheckout.updateOne(
    { _id: claimed._id },
    { $set: { orderId: order._id } },
  );

  await commitInventoryDeduction(order.items, claimed.cartId);

  if (claimed.appliedCouponCode) {
    await Coupon.findOneAndUpdate(
      { code: claimed.appliedCouponCode },
      {
        $inc: { currentUsageCount: 1 },
        ...(claimed.userId && {
          $push: {
            usedBy: {
              userId: claimed.userId,
              orderId: order._id,
              usedAt: new Date(),
            },
          },
        }),
      },
    );
  }

  await Cart.findByIdAndDelete(claimed.cartId);

  await PaymentTransaction.findOneAndUpdate(
    { gatewayTransactionId: transactionId },
    {
      $setOnInsert: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        gateway: gateway || claimed.paymentMethod,
        amount: order.pricing.total,
        currency: order.pricing.currency,
        status: "success",
        rawGatewayResponse,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  await broadcastNewOrder(order);

  waitUntil(
    enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order).catch((err) =>
      logger.error({ msg: "Order receipt send failed", error: err.message }),
    ),
  );

  return { order, created: true };
};
