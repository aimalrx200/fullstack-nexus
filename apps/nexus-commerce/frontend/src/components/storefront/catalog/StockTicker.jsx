// apps/nexus-commerce/frontend/src/components/storefront/catalog/StockTicker.jsx

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { productApi } from "../../../lib/api/productApi";

// Module-level batcher: collects product IDs requested within a 50ms window
// and fires a single POST /api/v1/products/batch request instead of N GETs.
const pendingIds = new Set();
let pendingResolvers = [];
let flushTimer = null;

function fetchProductStockBatched(productId) {
  return new Promise((resolve, reject) => {
    pendingIds.add(productId);
    pendingResolvers.push({ productId, resolve, reject });

    if (flushTimer) return;

    flushTimer = setTimeout(async () => {
      const ids = Array.from(pendingIds);
      const resolvers = pendingResolvers;
      pendingIds.clear();
      pendingResolvers = [];
      flushTimer = null;

      try {
        const res = await productApi.getProductsBatch(ids);
        const byId = new Map(
          (res?.products || []).map((p) => [String(p._id || p.id), p]),
        );
        for (const r of resolvers) {
          r.resolve(byId.get(String(r.productId)) || null);
        }
      } catch (err) {
        for (const r of resolvers) {
          r.reject(err);
        }
      }
    }, 50);
  });
}

export function StockTicker({
  productId,
  initialStock = 0,
  lowStockThreshold = 5,
}) {
  // Delay slightly so initial catalog paint uses `initialStock` immediately
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), 250);
    return () => clearTimeout(timer);
  }, []);

  // Shared 60s poll interval so tickers coalesce into one batch request
  const pollInterval = 60000;

  // Poll product stock via batched endpoint (no SSE, no N+1 GET fan-out)
  const { data: product } = useQuery({
    queryKey: ["product-stock", productId],
    queryFn: () => fetchProductStockBatched(productId),
    enabled: isReady && Boolean(productId),
    refetchInterval: pollInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 55000,
    retry: 1,
  });

  // Resolve stock defensively — API response shape can vary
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
