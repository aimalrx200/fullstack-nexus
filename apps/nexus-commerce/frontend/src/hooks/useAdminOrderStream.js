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

export function useAdminOrderStream() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const liveOrders = useSelector(selectLiveOrders);
  const orderCount = useSelector(selectLiveOrderCount);
  const soundAlertsEnabled = useSelector(selectSoundAlertsEnabled);

  // On reconnect (Vercel timeout → auto-reconnect), catch up on missed orders
  // by refetching the last 50 and dispatching as live entries if not already present.
  const handleReconnect = async () => {
    try {
      const data = await adminApi.getAllOrders({ page: 1, limit: 50 });
      const recent = data?.orders || [];
      const existingIds = new Set(liveOrders.map((o) => o.orderId));

      // Dispatch missing orders — pushLiveOrder prepends so newest first
      for (const order of recent) {
        const orderId = order._id || order.id;
        if (!existingIds.has(orderId)) {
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
      }

      // Also invalidate the React Query caches used by the orders page
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    } catch (err) {
      // Catch-up is best-effort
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
