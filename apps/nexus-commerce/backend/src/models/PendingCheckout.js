import mongoose from "mongoose";

const pendingCheckoutSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    guestSessionId: {
      type: String,
      default: null,
      index: true,
    },
    cartId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cart",
      required: true,
      index: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        variantId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Variant",
          required: true,
        },
        sku: { type: String, required: true },
        title: { type: String, required: true },
        variantTitle: { type: String },
        image: { type: String },
        unitPriceUSD: { type: Number, required: true },
        unitPricePKR: { type: Number, required: true },
        quantity: { type: Number, required: true },
        totalUSD: { type: Number, required: true },
        totalPKR: { type: Number, required: true },
      },
    ],
    shippingAddress: {
      recipientName: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
      countryCode: { type: String, required: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    pricing: {
      currency: { type: String, enum: ["USD", "PKR"], default: "USD" },
      subtotalUSD: { type: Number },
      subtotalPKR: { type: Number },
      shippingFeeUSD: { type: Number, default: 0 },
      shippingFeePKR: { type: Number, default: 0 },
      discountUSD: { type: Number, default: 0 },
      discountPKR: { type: Number, default: 0 },
      totalUSD: { type: Number },
      totalPKR: { type: Number },
      subtotal: { type: Number, required: true },
      shippingFee: { type: Number, required: true, default: 0 },
      tax: { type: Number, required: true, default: 0 },
      discount: { type: Number, required: true, default: 0 },
      total: { type: Number, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ["stripe", "jazzcash", "easypaisa"],
      required: true,
    },
    appliedCouponCode: {
      type: String,
      default: null,
    },
    stripeSessionId: {
      type: String,
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "expired"],
      default: "pending",
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("PendingCheckout", pendingCheckoutSchema);
