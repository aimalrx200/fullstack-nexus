import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const FUNNEL_COLORS = ["#3b82f6", "#6366f1", "#8b5cf6", "#10b981"];

export function ConversionFunnel() {
  const data = [
    { stage: "Catalog Views", count: 4800 },
    { stage: "Added to Bag", count: 1650 },
    { stage: "Checkout Locks", count: 820 },
    { stage: "Paid Orders", count: 640 },
  ];

  return (
    <div className="p-5 rounded-2xl bg-surface-card border border-border-main space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            Checkout Conversion Funnel
          </h3>
          <p className="text-xs text-text-muted">
            End-to-end user progression rate: 13.3%
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-brand-primary">
          High Performance
        </span>
      </div>

      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <XAxis
              type="number"
              stroke="var(--color-text-muted)"
              tick={{ fill: "var(--color-text-muted)" }}
              fontSize={11}
              fontFamily="monospace"
            />
            <YAxis
              dataKey="stage"
              type="category"
              stroke="var(--color-text-muted)"
              tick={{ fill: "var(--color-text-muted)" }}
              fontSize={11}
              width={110}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--color-surface-hover)", opacity: 0.4 }}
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
            />
            <Bar dataKey="count" radius={[0, 8, 8, 0]}>
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={FUNNEL_COLORS[index]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
