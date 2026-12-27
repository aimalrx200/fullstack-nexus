import crypto from "crypto";
import { runInventoryReconciliation } from "#services/inventoryReconciler.js";
import { asyncHandler } from "#utils/asyncHandler.js";
import env from "#config/env.js";

export const handleInventoryReconciliationCron = asyncHandler(
  async (req, res) => {
    // Standardized strictly on x-cron-secret (M2M authentication)
    const clientSecret = req.headers["x-cron-secret"];
    const provided = Buffer.from(clientSecret || "");
    const expected = Buffer.from(env.CRON_SECRET);
    const match =
      provided.length === expected.length &&
      crypto.timingSafeEqual(provided, expected);

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const result = await runInventoryReconciliation();

    return res.status(200).json({
      success: true,
      message: "Inventory reconciliation completed successfully.",
      timestamp: new Date().toISOString(),
      result,
    });
  },
);
