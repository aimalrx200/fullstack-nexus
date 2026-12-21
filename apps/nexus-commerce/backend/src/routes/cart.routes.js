// apps/nexus-commerce/backend/src/routes/cart.routes.js

import { Router } from "express";
import {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  applyCoupon,
  mergeGuestCart,
} from "#controllers/cart/cart.controller.js";
import { authMiddleware, optionalAuth } from "#middlewares/authMiddleware.js";
import { validate } from "#middlewares/validate.js";
import { ApplyCouponSchema } from "#validations/payment.validation.js";

const router = Router();

// Apply optionalAuth to all cart operations
router.use(optionalAuth);

// Cart Data & Line Item Mutations
router.get("/", getCart);
router.post("/add", addToCart);
router.patch("/items/:variantId", updateCartItemQuantity);
router.delete("/items/:variantId", removeFromCart);

// Promotional Code Application
router.post("/coupon", validate(ApplyCouponSchema), applyCoupon);

// Anonymous-to-Authenticated Cart Merging (strictly requires login)
router.post("/merge", authMiddleware, mergeGuestCart);

export default router;
