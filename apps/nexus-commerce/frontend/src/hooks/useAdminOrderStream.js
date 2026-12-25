// apps/nexus-commerce/frontend/src/hooks/useAdminOrderStream.js

import { useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery } from "@tanstack/react-query";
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
import { playOrderChime } from "../services/soundEffects";
import { adminApi } from "../lib/api/adminApi";

// Poll every 5s. Replaces the previous SSE subscription to /stream/admin —
// that endpoint held a 60s Lambda open per admin tab (continuous compute on
// Vercel Hobby). Polling 20 orders every 5s has a ~0.2% duty cycle.
const POLL_INTERVAL_MS = 5000;
const SEED_WINDOW_MS = 3 * 60 * 1000; // seed live feed with last 3 min of orders

/**
 * Map an order doc from GET /admin/orders to the shape the `liveOrders`
 * Redux slice expects (matches what the SSE `order:new` event used to push).
 */
function mapOrderToLiveEntry(order) {
  return {
    orderId: order._id || order.id,
    orderNumber: order.orderNumber,
    customerName:
      order.shippingAddress?.recipientName || order.customerEmail || "Customer",
    total: order.pricing?.total,
    currency: order.pricing?.currency,
    paymentMethod: order.paymentMethod,
    city: order.shippingAddress?.city,
    createdAt: order.createdAt,
    fulfillmentStatus: order.fulfillmentStatus,
  };
}

export function useAdminOrderStream() {
  const dispatch = useDispatch();
  const liveOrders = useSelector(selectLiveOrders);
  const orderCount = useSelector(selectLiveOrderCount);
  const soundAlertsEnabled = useSelector(selectSoundAlertsEnabled);

  // Tracks which orderIds have already been processed — prevents re-pushing
  // / re-sounding on subsequent polls (poll returns same 20 orders each time).
  const seenOrderIdsRef = useRef(new Set());
  // First poll seeds the live feed with recent orders (silent — no sound).
  // Subsequent polls push any newly-discovered recent order + play sound.
  const isFirstPollRef = useRef(true);

  const { data, isSuccess, isError } = useQuery({
    queryKey: ["admin", "live-orders-poll"],
    queryFn: () => adminApi.getAllOrders({ page: 1, limit: 20 }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: POLL_INTERVAL_MS - 1000,
    retry: 1,
  });

  // Process each poll result → push new orders to liveOrders, update statuses
  useEffect(() => {
    if (!isSuccess || !data?.orders) return;

    const isFirst = isFirstPollRef.current;
    const seedCutoff = Date.now() - SEED_WINDOW_MS;

    for (const order of data.orders) {
      const orderId = String(order._id || order.id);

      // Already processed this order on a previous poll
      if (seenOrderIdsRef.current.has(orderId)) {
        // Check for fulfillmentStatus changes on known orders
        const existing = liveOrders.find((o) => String(o.orderId) === orderId);
        if (
          existing &&
          order.fulfillmentStatus &&
          existing.fulfillmentStatus !== order.fulfillmentStatus
        ) {
          dispatch(
            updateLiveOrderStatus({
              orderId,
              status: order.fulfillmentStatus,
            }),
          );
        }
        continue;
      }

      // First time seeing this order
      seenOrderIdsRef.current.add(orderId);

      const createdAt = new Date(order.createdAt).getTime();
      const isRecent = createdAt > seedCutoff;

      // Skip historical orders — only show orders from within the seed window
      if (!isRecent) continue;

      dispatch(pushLiveOrder(mapOrderToLiveEntry(order)));

      // Play sound only for genuinely new orders (not the seed batch)
      if (!isFirst && soundAlertsEnabled) {
        playOrderChime();
      }
    }

    isFirstPollRef.current = false;
  }, [isSuccess, data, liveOrders, soundAlertsEnabled, dispatch]);

  const clearStream = () => {
    dispatch(clearLiveStream());
    seenOrderIdsRef.current.clear();
    isFirstPollRef.current = true; // next poll re-seeds silently
  };

  return {
    liveOrders,
    orderCount,
    soundAlertsEnabled,
    // For polling: "connected" = the most recent poll succeeded
    isConnected: isSuccess && !isError,
    toggleSound: () => dispatch(toggleSoundAlerts()),
    clearStream,
  };
}
