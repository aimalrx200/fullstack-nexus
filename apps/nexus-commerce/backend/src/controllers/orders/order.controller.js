// apps/nexus-commerce/backend/src/controllers/orders/order.controller.js

import mongoose from "mongoose";
import { Order, PendingCheckout, Cart, Coupon } from "#models/index.js";
import { asyncHandler } from "#utils/asyncHandler.js";
import { PaymentGatewayFactory } from "#gateways/PaymentGatewayFactory.js";
import { calculateShippingQuote } from "#services/googleMapsService.js";
import { broadcastNewOrder } from "#websockets/wsBroadcaster.js";
import { waitUntil } from "@vercel/functions";
import { enqueueJob, JOB_TYPES } from "#services/jobQueue.js";
import { logger } from "#config/logger.js";
import currency from "currency.js";
import {
  commitInventoryDeduction,
  acquireInventoryHold,
  releaseInventoryHold,
} from "#services/inventoryLockService.js";

/**
 * Creates a new order from an active Cart (Guest or Authenticated)
 * POST /api/v1/orders
 */
export const createOrder = asyncHandler(async (req, res) => {
  const {
    cartId,
    customerEmail,
    customerPhone,
    paymentMethod,
    shippingAddress,
    mobileNumber,
    idempotencyKey,
  } = req.body;

  const userId = req.user?._id || req.user?.id;
  const headerGuestId = req.headers["x-guest-session-id"];
  const bodyGuestId =
    typeof cartId === "string" && cartId.startsWith("guest_") ? cartId : null;
  const guestSessionId = headerGuestId || bodyGuestId;

  // 1. Strict Deterministic Cart Lookup
  let cart = null;
  const isObjectId =
    typeof cartId === "string" && mongoose.Types.ObjectId.isValid(cartId);

  if (isObjectId) {
    cart = await Cart.findById(cartId).populate(
      "items.productId items.variantId",
    );
  }

  if (!cart && userId) {
    cart = await Cart.findOne({ userId }).populate(
      "items.productId items.variantId",
    );
  }

  if (!cart && guestSessionId) {
    cart = await Cart.findOne({ guestSessionId }).populate(
      "items.productId items.variantId",
    );
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "Your shopping bag is empty." });
  }

  // Filter out any dead/deleted variants
  const validCartItems = cart.items.filter(
    (item) => item.variantId && item.productId,
  );

  if (validCartItems.length === 0) {
    return res.status(400).json({
      success: false,
      message: "The items in your bag are no longer available.",
    });
  }

  const isPKR = shippingAddress.countryCode === "PK";
  const currencyCode = isPKR ? "PKR" : "USD";

  // 2. Server-Authoritative Price Calculation
  let subtotalUSD = currency(0);
  let subtotalPKR = currency(0);
  const orderItems = [];

  for (const item of validCartItems) {
    const variant = item.variantId;
    const product = item.productId;

    const unitPriceUSD = variant.priceOverrideUSD || product.basePriceUSD || 0;
    const unitPricePKR =
      variant.priceOverridePKR || product.basePricePKR || unitPriceUSD * 280;

    subtotalUSD = subtotalUSD.add(
      currency(unitPriceUSD).multiply(item.quantity),
    );
    subtotalPKR = subtotalPKR.add(
      currency(unitPricePKR).multiply(item.quantity),
    );

    orderItems.push({
      productId: product._id,
      variantId: variant._id,
      sku: variant.sku,
      title: product.title,
      variantTitle: variant.title,
      image: variant.image || product.images?.[0]?.url,
      unitPriceUSD,
      unitPricePKR,
      quantity: Number(item.quantity),
      totalUSD: currency(unitPriceUSD).multiply(item.quantity).value,
      totalPKR: currency(unitPricePKR).multiply(item.quantity).value,
    });
  }

  // 3. Acquire 10-Minute Hold to Prevent Race Conditions During Checkout
  const activeSessionId = guestSessionId || userId || `sess_${Date.now()}`;
  for (const item of validCartItems) {
    const holdRes = await acquireInventoryHold({
      variantId: item.variantId._id,
      sessionId: activeSessionId,
      cartId: cart._id,
      quantity: Number(item.quantity),
    });

    if (!holdRes.success) {
      // Compensating action: release any holds already acquired in this loop
      await releaseInventoryHold(activeSessionId, cart._id);
      return res.status(409).json({
        success: false,
        message:
          holdRes.message ||
          `Variant ${item.variantId.title || "item"} is out of stock.`,
      });
    }
  }

  // 4. Calculate Shipping Quote
  const shippingQuote = await calculateShippingQuote({
    destinationAddress: `${shippingAddress.street}, ${shippingAddress.city}, ${shippingAddress.country}`,
    destinationCity: shippingAddress.city,
    destinationCoordinates: shippingAddress.coordinates,
  });

  const shippingFeeUSD = shippingQuote.shippingFeeUSD || 2.5;
  const shippingFeePKR = shippingQuote.shippingFeePKR || 350;

  // 5. Coupon Calculation
  let discountUSD = currency(0);
  let discountPKR = currency(0);
  if (cart.appliedCoupon?.discountPercent > 0) {
    discountUSD = subtotalUSD.multiply(
      cart.appliedCoupon.discountPercent / 100,
    );
    discountPKR = subtotalPKR.multiply(
      cart.appliedCoupon.discountPercent / 100,
    );
  }

  const grandTotalUSD = subtotalUSD
    .add(shippingFeeUSD)
    .subtract(discountUSD).value;
  const grandTotalPKR = subtotalPKR
    .add(shippingFeePKR)
    .subtract(discountPKR).value;
  const orderNumber = `NEX-${Date.now().toString().slice(-6)}`;

  // 6. Create Order Record (COD immediately; online gateways deferred via PendingCheckout)
  const isCOD = paymentMethod === "cod";

  const sharedCheckoutData = {
    orderNumber,
    userId: userId || null,
    guestSessionId: !userId ? guestSessionId || null : null,
    cartId: cart._id,
    customerEmail: customerEmail.toLowerCase().trim(),
    customerPhone,
    items: orderItems,
    shippingAddress: {
      ...shippingAddress,
      coordinates: shippingQuote.destinationCoordinates,
    },
    pricing: {
      currency: currencyCode,
      subtotalUSD: subtotalUSD.value,
      subtotalPKR: subtotalPKR.value,
      shippingFeeUSD,
      shippingFeePKR,
      discountUSD: discountUSD.value,
      discountPKR: discountPKR.value,
      totalUSD: grandTotalUSD,
      totalPKR: grandTotalPKR,
      subtotal: isPKR ? subtotalPKR.value : subtotalUSD.value,
      shippingFee: isPKR ? shippingFeePKR : shippingFeeUSD,
      discount: isPKR ? discountPKR.value : discountUSD.value,
      total: isPKR ? grandTotalPKR : grandTotalUSD,
    },
    paymentMethod,
  };

  if (!isCOD) {
    const pendingCheckout = await PendingCheckout.create({
      ...sharedCheckoutData,
      appliedCouponCode: cart.appliedCoupon?.code || null,
      status: "pending",
    });

    const gateway = PaymentGatewayFactory.getAdapter(paymentMethod);
    const paymentResult = await gateway.initiatePayment({
      order: pendingCheckout,
      mobileNumber,
      idempotencyKey,
    });

    if (paymentResult?.sessionId) {
      await PendingCheckout.updateOne(
        { _id: pendingCheckout._id },
        { $set: { stripeSessionId: paymentResult.sessionId } },
      );
    }

    return res.status(201).json({
      success: true,
      isPendingCheckout: true,
      pendingCheckoutId: pendingCheckout._id,
      order: pendingCheckout,
      payment: paymentResult,
    });
  }

  const order = await Order.create({
    ...sharedCheckoutData,
    paymentStatus: "pending",
    fulfillmentStatus: "confirmed",
    timeline: [
      {
        status: "Order Confirmed (COD)",
        note: "Booking confirmed via Cash on Delivery. Dispatched for fulfillment.",
        triggeredBy: req.user?.name || "customer",
      },
    ],
  });

  // 7. Cash on Delivery (COD) Immediate Commitment:
  // Deduct physical warehouse stock immediately and clear the temporary hold
  await commitInventoryDeduction(order.items, cart._id);

  // Atomically increment coupon usage if applied
  if (cart.appliedCoupon?.code) {
    await Coupon.findOneAndUpdate(
      { code: cart.appliedCoupon.code },
      {
        $inc: { currentUsageCount: 1 },
        ...(userId && {
          $push: {
            usedBy: {
              userId,
              orderId: order._id,
              usedAt: new Date(),
            },
          },
        }),
      },
    );
  }

  // 8. Payment Gateway Integration
  const gateway = PaymentGatewayFactory.getAdapter(paymentMethod);
  const paymentResult = await gateway.initiatePayment({
    order,
    mobileNumber,
    idempotencyKey,
  });

  await broadcastNewOrder(order);

  waitUntil(
    enqueueJob(JOB_TYPES.SEND_ORDER_RECEIPT, order).catch((err) =>
      logger.error({ msg: "Order receipt send failed", error: err.message }),
    ),
  );

  // Safely delete the checked-out cart document
  await Cart.findByIdAndDelete(cart._id);

  return res.status(201).json({
    success: true,
    order,
    payment: paymentResult,
  });
});

/**
 * Retrieves a single order by ObjectId or orderNumber with permission guards
 * GET /api/v1/orders/:orderId
 */
export const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const queryEmail = (req.query.email || req.headers["x-customer-email"] || "")
    .trim()
    .toLowerCase();

  const isObjectId =
    typeof orderId === "string" && mongoose.Types.ObjectId.isValid(orderId);

  const order = await Order.findOne({
    $or: [...(isObjectId ? [{ _id: orderId }] : []), { orderNumber: orderId }],
  });

  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });
  }

  const isStaff = ["support_agent", "merchant_admin", "super_admin"].includes(
    req.user?.role,
  );
  const isRegisteredOwner =
    req.user &&
    order.userId &&
    (req.user._id || req.user.id) === order.userId.toString();
  // ⚡ Guest access: session-id match (same-browser) OR email match (receipt link)
  const reqGuestId =
    req.headers["x-guest-session-id"] || req.query.guestSessionId || "";
  const isGuestSessionMatch =
    !order.userId &&
    reqGuestId &&
    order.guestSessionId &&
    order.guestSessionId === reqGuestId;
  const isGuestEmailMatch =
    !order.userId &&
    queryEmail &&
    queryEmail === order.customerEmail.toLowerCase();

  if (
    !isStaff &&
    !isRegisteredOwner &&
    !isGuestSessionMatch &&
    !isGuestEmailMatch
  ) {
    return res
      .status(403)
      .json({ success: false, message: "Unauthorized access to order." });
  }

  return res.status(200).json({ success: true, order });
});

/**
 * Retrieves paginated orders for the authenticated customer
 * GET /api/v1/orders/my-orders
 */
export const getCustomerOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const userId = req.user?._id || req.user?.id;
  const query = { userId };

  const [orders, totalCount] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    orders,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    },
  });
});
