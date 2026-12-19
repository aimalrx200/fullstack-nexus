"use client";

// apps/portfolio/src/components/concepts/use-live-ping.js

import { useState } from "react";
import useSWR from "swr";

const HISTORY_LENGTH = 24;

async function measureRoundTrip(url) {
  const startedAt = performance.now();
  try {
    // no-cors gives an opaque response, which is enough to time a real round trip.
    await fetch(url, { mode: "no-cors", cache: "no-store" });
    return { ok: true, ms: Math.round(performance.now() - startedAt) };
  } catch {
    return { ok: false, ms: null };
  }
}

export function useLivePing(url, refreshInterval = 12000) {
  const [history, setHistory] = useState([]);

  const { data } = useSWR(
    url ? ["concept-ping", url] : null,
    () => measureRoundTrip(url),
    {
      refreshInterval,
      revalidateOnFocus: false,
      dedupingInterval: 3000,
      onSuccess: (result) => {
        if (result.ms == null) return;
        setHistory((prev) => [...prev, result.ms].slice(-HISTORY_LENGTH));
      },
    },
  );

  return {
    status: data ? (data.ok ? "online" : "degraded") : "measuring",
    ms: data?.ms ?? null,
    history,
  };
}
