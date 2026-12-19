"use client";

// apps/portfolio/src/components/concepts/hud/HudHealthPanel.jsx

import { PROJECTS } from "../concept-content";
import { useLivePing } from "../use-live-ping";

export function HudHealthPanel() {
  const commerce = useLivePing(PROJECTS[0].links.liveDemo, 8000);
  const vault = useLivePing(PROJECTS[1].links.liveDemo, 8000);
  const ats = useLivePing(PROJECTS[2].links.liveDemo, 8000);
  const pings = [commerce, vault, ats];

  const online = pings.filter((p) => p.status === "online");
  const avg = online.length
    ? Math.round(online.reduce((sum, p) => sum + p.ms, 0) / online.length)
    : null;
  const allMeasured = pings.every((p) => p.status !== "measuring");

  return (
    <section
      aria-labelledby="hud-health-title"
      className="flex h-full flex-col border border-hud-line bg-hud-panel"
    >
      <div className="flex items-center justify-between border-b border-hud-line px-5 py-3">
        <h2
          id="hud-health-title"
          className="font-hud text-xs uppercase tracking-widest"
        >
          system.health
        </h2>
        <span className="inline-flex items-center gap-2 font-hud text-[11px] text-hud-green">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-hud-green opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-hud-green" />
          </span>
          live
        </span>
      </div>

      <div className="grid grid-cols-2 border-b border-hud-line">
        <div className="flex flex-col gap-1 border-r border-hud-line px-5 py-4">
          <span className="font-hud text-[11px] uppercase text-hud-dim">
            services up
          </span>
          <span className="font-hud text-2xl tabular-nums text-hud-fg">
            {allMeasured ? `${online.length}/${pings.length}` : "…"}
          </span>
        </div>
        <div className="flex flex-col gap-1 px-5 py-4">
          <span className="font-hud text-[11px] uppercase text-hud-dim">
            mean rtt
          </span>
          <span className="font-hud text-2xl tabular-nums text-hud-cyan">
            {avg != null ? `${avg}ms` : "…"}
          </span>
        </div>
      </div>

      <ul className="flex flex-1 flex-col" aria-live="polite">
        {PROJECTS.map((project, i) => (
          <HealthRow key={project.id} project={project} ping={pings[i]} />
        ))}
      </ul>

      <p className="border-t border-hud-line px-5 py-3 text-[11px] leading-relaxed text-hud-dim">
        Round-trip latency measured from your browser to each live deployment,
        sampled every 8s.
      </p>
    </section>
  );
}

function HealthRow({ project, ping }) {
  const dotClass =
    ping.status === "online"
      ? "bg-hud-green"
      : ping.status === "measuring"
        ? "bg-hud-dim"
        : "bg-status-warning";

  return (
    <li className="flex flex-1 items-center justify-between gap-4 border-b border-hud-line px-5 py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-2 font-hud text-sm">
          <span className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
          {project.code}
        </span>
        <span className="truncate text-xs text-hud-dim">{project.name}</span>
      </div>
      <div className="flex items-center gap-4">
        <Sparkline values={ping.history} />
        <span className="w-16 text-right font-hud text-sm tabular-nums text-hud-cyan">
          {ping.ms != null ? `${ping.ms}ms` : ping.status === "measuring" ? "…" : "n/a"}
        </span>
      </div>
    </li>
  );
}

function Sparkline({ values }) {
  const width = 80;
  const height = 24;
  if (values.length < 2) {
    return (
      <span
        className="block h-6 w-20 border-b border-dashed border-hud-line"
        aria-hidden="true"
      />
    );
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = width / (values.length - 1);
  const points = values
    .map((v, i) => `${(i * step).toFixed(1)},${(height - ((v - min) / range) * (height - 4) - 2).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="text-hud-green"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
