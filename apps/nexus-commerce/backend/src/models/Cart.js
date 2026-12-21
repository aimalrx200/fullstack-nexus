import mongoose from "mongoose";
import { GUEST_CART_TTL_SECONDS } from "#config/time.constants.js";

const cartItemSchema = new mongoose.Schema({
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
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
  },
  priceAtAdditionUSD: {
    type: Number,
    required: true,
  },
  priceAtAdditionPKR: {
    type: Number,
    required: true,
  },
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      sparse: true,
      index: true,
    },
    guestSessionId: {
      type: String,
      sparse: true,
      index: true,
    },
    items: [cartItemSchema],
    appliedCoupon: {
      code: { type: String, uppercase: true },
      discountPercent: { type: Number, default: 0 },
      discountAmountUSD: { type: Number, default: 0 },
      discountAmountPKR: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  },
);

// Native MongoDB Partial TTL index:
// Automatically purges abandoned/empty GUEST carts after 7 days of inactivity,
// while preserving authenticated users' saved carts.
cartSchema.index(
  { updatedAt: 1 },
  {
    expireAfterSeconds: GUEST_CART_TTL_SECONDS,
    partialFilterExpression: { guestSessionId: { $exists: true } },
  },
);

// 1. Declare the model first
const Cart = mongoose.model("Cart", cartSchema);

// 2. Now Cart exists, so you can safely attach the event listener
Cart.on("index", (err) => {
  if (err) {
    console.error("❌ Cart TTL Index creation failed:", err.message);
  } else {
    console.log("✅ Cart TTL Index created successfully!");
  }
});

// 3. Export the model
export default Cart;
