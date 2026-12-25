import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import apiClient from "../../../lib/api/client";

export function StockTicker({
  productId,
  initialStock = 0,
  lowStockThreshold = 5,
}) {
  // Poll product stock every 30s — no SSE connection, no Lambda compute while idle
  const { data } = useQuery({
    queryKey: ["product-stock", productId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/products/${productId}`);
      return data;
    },
    enabled: Boolean(productId),
    refetchInterval: 30000, // 30s cadence
    refetchIntervalInBackground: false, // pause polling when tab hidden
    refetchOnWindowFocus: true, // instant refresh on tab focus
    staleTime: 25000,
    retry: 1,
  });

  // Resolve stock defensively — API response shape can vary
  const product = data?.product ?? data;
  let stock = initialStock;

  if (product) {
    if (typeof product.aggregatedStock === "number") {
      // Best case — backend returns total aggregated stock
      stock = product.aggregatedStock;
    } else if (Array.isArray(product.variants) && product.variants.length > 0) {
      // Sum variant stocks (fixes the variant-vs-product mismatch the old SSE had)
      stock = product.variants.reduce(
        (sum, v) => sum + (typeof v.stock === "number" ? v.stock : 0),
        0,
      );
    } else if (typeof product.stock === "number") {
      // Fallback — product-level stock field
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
