"use client";

// apps/portfolio/src/components/telemetry/LiveGatewayPing.jsx

import { useState, useEffect } from "react";

export function LiveGatewayPing({ compact = false }) {
  const [telemetry, setTelemetry] = useState({
    status: "measuring", // 'measuring' | 'online' | 'degraded' | 'offline'
    latencyMs: null,
    httpStatus: null,
  });

  useEffect(() => {
    let isMounted = true;

    const checkServiceHealth = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Health endpoint failed");
        }
        const data = await res.json();

        if (isMounted) {
          setTelemetry({
            status: data.status || "degraded",
            latencyMs: typeof data.latencyMs === "number" ? data.latencyMs : null,
            httpStatus: data.httpStatus ?? null,
          });
        }
      } catch {
        if (isMounted) {
          setTelemetry({
            status: "offline",
            latencyMs: null,
            httpStatus: null,
          });
        }
      }
    };

    checkServiceHealth();
    const interval = setInterval(checkServiceHealth, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const { status, latencyMs, httpStatus } = telemetry;

  const config = {
    measuring: {
      dotColor: "bg-amber-400",
      label: "Checking API...",
      compactLabel: "Checking",
    },
    online: {
      dotColor: "bg-emerald-500",
      label:
        latencyMs !== null
          ? `Gateway Operational · ${latencyMs}ms`
          : "Gateway Operational",
      compactLabel: latencyMs !== null ? `${latencyMs}ms` : "Online",
    },
    degraded: {
      dotColor: "bg-amber-400",
      label: httpStatus ? `Degraded (HTTP ${httpStatus})` : "Degraded",
      compactLabel: httpStatus ? `${httpStatus}` : "Degraded",
    },
    offline: {
      dotColor: "bg-red-500",
      label: "Gateway Unreachable",
      compactLabel: "Offline",
    },
  };

  const current = config[status] || config.measuring;

  return (
    <div
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-surface-border bg-surface-card text-xs transition-colors shrink-0"
      title={`API Gateway Health: ${current.label}`}
      aria-label={`API Gateway Health: ${current.label}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {status === "online" && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${current.dotColor}`}
          />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${current.dotColor}`}
        />
      </span>

      <span className="font-mono text-xs text-text-main whitespace-nowrap">
        {compact ? (
          <>
            <span className="sm:hidden">{current.compactLabel}</span>
            <span className="hidden sm:inline">{current.label}</span>
          </>
        ) : (
          current.label
        )}
      </span>
    </div>
  );
}
