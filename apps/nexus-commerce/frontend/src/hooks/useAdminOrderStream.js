// apps/nexus-commerce/frontend/src/hooks/useAdminOrderStream.js

import { useSelector, useDispatch } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import {
  pushLiveOrder,
  updateLiveOrderStatus,
  toggleSoundAlerts,
  clearLiveStream,
} from "../redux/slices/adminStreamSlice";
import {
  selectLiveOrders,
  selectLiveOrderCount,
  selectSoundAlertsEnabled,
} from "../redux/selectors/adminSelectors";
import { useRealTimeStream } from "./useRealTimeStream";
import { playOrderChime } from "../services/soundEffects";
import { adminApi } from "../lib/api/adminApi";

// ⚡ Fallback catch-up window for fresh page loads (empty live feed).
// Only orders created within this window are pulled into the live radar —
// everything older stays in RecentOrdersCard / Orders page.
const RECONNECT_FALLBACK_WINDOW_MS = 3 * 60 * 1000;

export function useAdminOrderStream() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const liveOrders = useSelector(selectLiveOrders);
  const orderCount = useSelector(selectLiveOrderCount);
  const soundAlertsEnabled = useSelector(selectSoundAlertsEnabled);

  // On reconnect (Vercel 60s timeout → auto-reconnect), catch up on orders
  // that were missed during the disconnect.
  //
  // ⚡ Cutoff logic:
  //   - If liveOrders has entries: cutoff = newest live order's createdAt
  //     → we only fetch orders created AFTER the newest one we already have
  //   - If liveOrders is empty (fresh load): cutoff = now - 3 min
  //     → we only show orders from the last 3 minutes
  //
  // The old version fetched 50 historical orders and pushed them all into
  // `liveOrders` on the first reconnect → the "50 orders flood" bug.
  const handleReconnect = async () => {
    try {
      const data = await adminApi.getAllOrders({ page: 1, limit: 50 });
      const recent = data?.orders || [];
      const existingIds = new Set(liveOrders.map((o) => o.orderId));

      // Compute the cutoff defensively
      let cutoff = Date.now() - RECONNECT_FALLBACK_WINDOW_MS;
      if (liveOrders.length > 0) {
        const newestLiveAt = liveOrders[0]?.createdAt;
        if (newestLiveAt) {
          const ts = new Date(newestLiveAt).getTime();
          if (!Number.isNaN(ts)) {
            cutoff = Math.max(cutoff, ts);
          }
        }
      }

      for (const order of recent) {
        const orderId = order._id || order.id;
        if (existingIds.has(orderId)) continue;

        const created = new Date(order.createdAt).getTime();
        if (Number.isNaN(created) || created <= cutoff) continue;

        dispatch(
          pushLiveOrder({
            orderId,
            orderNumber: order.orderNumber,
            customerName:
              order.shippingAddress?.recipientName ||
              order.customerEmail ||
              "Customer",
            total: order.pricing?.total,
            currency: order.pricing?.currency,
            paymentMethod: order.paymentMethod,
            city: order.shippingAddress?.city,
            createdAt: order.createdAt,
          }),
        );
      }

      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    } catch (err) {
      console.warn("Admin order stream reconnect catch-up skipped:", err);
    }
  };

  const { isConnected } = useRealTimeStream({
    channelType: "admin",
    events: {
      "order:new": (order) => {
        dispatch(pushLiveOrder(order));
        if (soundAlertsEnabled) playOrderChime();
      },
      "order:status_updated": (data) => {
        dispatch(updateLiveOrderStatus(data));
      },
    },
    onReconnect: handleReconnect,
  });

  return {
    liveOrders,
    orderCount,
    soundAlertsEnabled,
    isConnected,
    toggleSound: () => dispatch(toggleSoundAlerts()),
    clearStream: () => dispatch(clearLiveStream()),
  };
}
