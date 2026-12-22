import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useCurrency } from "../../../hooks/useCurrency";

export function SalesChart({ data = [] }) {
  const { formatPrice } = useCurrency();

  const chartData =
    data.length > 0
      ? data
      : [
          { day: "Mon", gmv: 1200, orders: 14 },
          { day: "Tue", gmv: 2100, orders: 22 },
          { day: "Wed", gmv: 1800, orders: 19 },
          { day: "Thu", gmv: 3400, orders: 38 },
          { day: "Fri", gmv: 4200, orders: 49 },
          { day: "Sat", gmv: 5600, orders: 62 },
          { day: "Sun", gmv: 4900, orders: 54 },
        ];

  return (
    <div className="p-5 rounded-2xl bg-surface-card border border-border-main space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            Gross Merchandise Value (GMV)
          </h3>
          <p className="text-xs text-text-muted">
            7-Day rolling sales performance
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
          +24.8% vs last week
        </span>
      </div>

      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="gmvAreaGlow" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-brand-primary)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-brand-primary)"
                  stopOpacity={0.0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border-subtle)"
            />
            <XAxis
              dataKey="day"
              stroke="var(--color-text-muted)"
              tick={{ fill: "var(--color-text-muted)" }}
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
            />
            <YAxis
              stroke="var(--color-text-muted)"
              tick={{ fill: "var(--color-text-muted)" }}
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-surface-card)",
                borderColor: "var(--color-border-main)",
                color: "var(--color-text-main)",
                borderRadius: "0.75rem",
                fontSize: "12px",
                fontFamily: "monospace",
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)",
              }}
              itemStyle={{ color: "var(--color-text-main)" }}
              labelStyle={{ color: "var(--color-text-muted)" }}
              formatter={(val) => [formatPrice(val, val * 280), "GMV Revenue"]}
            />
            <Area
              type="monotone"
              dataKey="gmv"
              stroke="var(--color-brand-primary)"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#gmvAreaGlow)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
