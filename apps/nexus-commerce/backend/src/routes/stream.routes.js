// apps/nexus-commerce/backend/src/routes/stream.routes.js
import { Router } from "express";
import { authMiddleware, optionalAuth } from "#middlewares/authMiddleware.js";
import { requireRoles } from "#middlewares/rbacMiddleware.js";
import {
  streamAdminOrders,
  streamOrderTracking,
  streamProductStock,
  streamChat,
} from "#controllers/stream/stream.controller.js";

const router = Router();

// 1. Merchant & Support Live Stream (Support Agent, Merchant Admin, Super Admin)
router.get(
  "/admin",
  authMiddleware,
  requireRoles("support_agent", "merchant_admin", "super_admin"),
  streamAdminOrders,
);

// 2. Live Order Courier GPS Tracking Stream (Supports Guest + Auth)
router.get("/orders/:orderId", optionalAuth, streamOrderTracking);

// 3. Public Flash-Sale Stock Stream (Open to all shoppers)
router.get("/products/:productId", optionalAuth, streamProductStock);

// 4. Live Chat Message Stream (Supports Guest + Auth)
router.get("/chat/:conversationId", optionalAuth, streamChat);

export default router;
