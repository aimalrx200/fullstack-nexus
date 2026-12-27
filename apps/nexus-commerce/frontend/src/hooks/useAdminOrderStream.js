// apps/nexus-commerce/frontend/src/hooks/useAdminOrderStream.js

import { useEffect, useRef, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { playOrderChime } from "../services/soundEffects";
import { adminApi } from "../lib/api/adminApi";
import { queryKeys } from "../lib/api/queryKeys";

const POLL_INTERVAL_MS = 5000;
const SEED_WINDOW_MS = 180000; // 3 minutes

function mapOrderToLiveEntry(order) {
  return {
    orderId: order._id || order.id,
    orderNumber: order.orderNumber,
    customerName: order.shippingAddress?.recipientName || order.customerEmail,
    total: order.pricing?.total,
    currency: order.pricing?.currency,
    paymentMethod: order.paymentMethod,
    city: order.shippingAddress?.city,
    createdAt: order.createdAt,
    fulfillmentStatus: order.fulfillmentStatus,
  };
}

export function useAdminOrderStream() {
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(true);
  const seenOrderIdsRef = useRef(new Set());
  const isFirstPollRef = useRef(true);

  const { data, isSuccess, isError, dataUpdatedAt } = useQuery({
    queryKey: queryKeys.admin.orders({}),
    queryFn: () => adminApi.getAllOrders(),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 4000,
    retry: 1,
  });

  const liveOrders = useMemo(() => {
    const orders = data?.orders;
    if (!orders || !Array.isArray(orders)) return [];

    const now = dataUpdatedAt;
    const seen = new Set();
    const result = [];

    for (const order of orders) {
      const createdAtMs = new Date(order.createdAt).getTime();
      if (now - createdAtMs >= SEED_WINDOW_MS) continue;

      const entry = mapOrderToLiveEntry(order);
      const idKey = String(entry.orderId);
      if (seen.has(idKey)) continue;
      seen.add(idKey);
      result.push(entry);
    }

    return result;
  }, [data?.orders, dataUpdatedAt]);

  useEffect(() => {
    const orders = data?.orders;
    if (!isSuccess || !orders) return;

    for (const order of orders) {
      const orderId = String(order._id || order.id);
      if (seenOrderIdsRef.current.has(orderId)) continue;

      seenOrderIdsRef.current.add(orderId);
      if (!isFirstPollRef.current && soundAlertsEnabled) {
        playOrderChime();
      }
    }

    isFirstPollRef.current = false;
  }, [isSuccess, data?.orders, soundAlertsEnabled]);

  return {
    liveOrders,
    orderCount: liveOrders.length,
    soundAlertsEnabled,
    isConnected: isSuccess && !isError,
    toggleSound: () => setSoundAlertsEnabled((s) => !s),
    clearStream: () => {
      seenOrderIdsRef.current.clear();
      isFirstPollRef.current = true;
    },
  };
}
