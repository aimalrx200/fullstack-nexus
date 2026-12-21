// apps/nexus-commerce/backend/src/controllers/checkout/checkout.controller.js

import {
  acquireInventoryHold,
  releaseInventoryHold,
} from "#services/inventoryLockService.js";
import { calculateShippingQuote } from "#services/googleMapsService.js";
import { asyncHandler } from "#utils/asyncHandler.js";

/**
 * Explicitly locks inventory for 10 minutes when moving between checkout steps.
 * POST /api/v1/checkout/hold
 */
export const holdCheckoutInventory = asyncHandler(async (req, res) => {
  const { items, sessionId, cartId } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No items provided for stock hold.",
    });
  }

  const activeSessionId =
    sessionId ||
    req.user?._id ||
    req.user?.id ||
    req.headers["x-guest-session-id"];
  const holdResults = [];

  for (const item of items) {
    const variantId = item.variantId?._id || item.variantId;
    const quantity = Number(item.quantity) || 1;

    const result = await acquireInventoryHold({
      variantId,
      sessionId: activeSessionId,
      cartId,
      quantity,
    });

    if (!result.success) {
      // Compensating action: release any previously acquired holds
      await releaseInventoryHold(activeSessionId, cartId);
      return res.status(409).json({
        success: false,
        message: result.message || "Insufficient stock remaining.",
      });
    }

    holdResults.push(result);
  }

  return res.status(200).json({
    success: true,
    message: "Stock successfully locked for 10 minutes during checkout.",
    holds: holdResults,
  });
});

/**
 * Computes live shipping quotes using destination address and coordinates.
 * POST /api/v1/checkout/shipping-quote
 */
export const getShippingQuote = asyncHandler(async (req, res) => {
  const { destinationCity, destinationCoordinates } = req.body;
  const quote = calculateShippingQuote({
    destinationCity,
    destinationCoordinates,
  });
  return res.status(200).json({ success: true, quote });
});
