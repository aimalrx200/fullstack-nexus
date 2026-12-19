// apps/portfolio/src/app/api/health/route.js

import { NextResponse } from "next/server";

const DEFAULT_GATEWAY_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL ||
  "https://fullstack-nexus-backend.vercel.app/api/v1";

export async function GET() {
  const startedAt = Date.now();

  try {
    const response = await fetch(DEFAULT_GATEWAY_URL, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const latencyMs = Date.now() - startedAt;

    if (response.ok) {
      return NextResponse.json({
        status: "online",
        httpStatus: response.status,
        latencyMs,
      });
    }

    return NextResponse.json({
      status: "degraded",
      httpStatus: response.status,
      latencyMs,
    });
  } catch {
    return NextResponse.json({
      status: "offline",
      httpStatus: null,
      latencyMs: null,
    });
  }
}
