// apps/nexus-commerce/frontend/src/components/storefront/catalog/StockTicker.jsx

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import apiClient from "../../../lib/api/client";

export function StockTicker({
  productId,
  initialStock = 0,
  lowStockThreshold = 5,
}) {
  // ⚡ Delay the initial fetch by 0-5s per ticker so a catalog page with
  // 12+ StockTickers doesn't trigger 12 simultaneous Lambda cold starts.
  // The badge shows `initialStock` (accurate from catalog data) during the
  // delay, so the user sees the correct value throughout.
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    const delay = Math.floor(Math.random() * 5000); // 0-4999ms
    const timer = setTimeout(() => setIsReady(true), delay);
    return () => clearTimeout(timer);
  }, []);

  // ⚡ Jitter the poll interval per-ticker (60-90s) so subsequent polls also
  // spread out instead of firing in a synchronized burst.
  const pollInterval = useMemo(
    () => 60000 + Math.floor(Math.random() * 30000),
    [productId],
  );

  // Poll product stock — no SSE, no Lambda compute while idle
  const { data } = useQuery({
    queryKey: ["product-stock", productId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/products/${productId}`);
      return data;
    },
    enabled: isReady && Boolean(productId),
    refetchInterval: pollInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 55000, // < min(refetchInterval=60000) so focus triggers refetch
    retry: 1,
  });

  // Resolve stock defensively — API response shape can vary
  const product = data?.product ?? data;
  let stock = initialStock;

  if (product) {
    if (typeof product.aggregatedStock === "number") {
      stock = product.aggregatedStock;
    } else if (Array.isArray(product.variants) && product.variants.length > 0) {
      stock = product.variants.reduce(
        (sum, v) => sum + (typeof v.stock === "number" ? v.stock : 0),
        0,
      );
    } else if (typeof product.stock === "number") {
      stock = product.stock;
    }
  }

  if (stock <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-700 dark:text-rose-400 border border-rose-500/25 text-[11px] font-mono font-semibold">
        Out of Stock
      </span>
    );
  }

  const isLowStock = stock <= lowStockThreshold;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border transition-colors ${
        isLowStock
          ? "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25"
          : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
      }`}
    >
      <Radio className={`w-3 h-3 ${isLowStock ? "animate-pulse" : ""}`} />
      <span>{isLowStock ? `Only ${stock} left!` : "In Stock"}</span>
    </span>
  );
}
