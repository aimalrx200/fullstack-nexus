// apps/portfolio/src/components/architecture/SystemTopology.jsx

import { Sparkles, ShieldCheck, Zap, Layers, CheckCircle2 } from "lucide-react";
import { LiveGatewayPing } from "../telemetry/LiveGatewayPing";

const ARCHITECTURE_PILLARS = [
  {
    tag: "EXPERIENCE",
    title: "Intuitive Interfaces",
    desc: "Thoughtful layouts, responsive controls, and smooth navigation that make complex workflows feel natural.",
    footer: "Clean & accessible",
    icon: Sparkles,
    badgeClass: "bg-brand-primary/10 text-brand-primary",
    accentClass: "text-brand-primary",
  },
  {
    tag: "PRIVACY",
    title: "Security-First Design",
    desc: "Disciplined session management, protected access barriers, and sensitive data safeguards across all views.",
    footer: "Safe & reliable",
    icon: ShieldCheck,
    badgeClass: "bg-brand-secondary/10 text-brand-secondary",
    accentClass: "text-brand-secondary",
  },
  {
    tag: "SPEED",
    title: "Fast & Responsive",
    desc: "Lightweight bundles and optimized rendering guarantee snappier page transitions on desktop and mobile.",
    footer: "Instant feedback",
    icon: Zap,
    badgeClass: "bg-status-success/10 text-status-success",
    accentClass: "text-status-success",
  },
  {
    tag: "STRUCTURE",
    title: "Modular Architecture",
    desc: "Clean, reusable component systems and predictable state handling designed for stability and future growth.",
    footer: "Scalable code",
    icon: Layers,
    badgeClass: "bg-status-warning/10 text-status-warning",
    accentClass: "text-status-warning",
  },
];

export function SystemTopology() {
  return (
    <section
      id="topology"
      className="py-16 sm:py-20 border-b border-surface-border bg-surface-app"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header + Honest Telemetry Status */}
        <div className="mb-10 sm:mb-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <span className="inline-block font-mono text-xs uppercase tracking-widest text-brand-primary mb-2">
              Core Standards &amp; Telemetry
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-text-main tracking-tight">
              Crafted for usability, speed, and privacy.
            </h2>
            <p className="text-sm text-text-subtle mt-2 max-w-2xl leading-relaxed">
              Every project in this monorepo is built around fundamental
              systems principles to deliver clean, resilient, and verifiable
              experiences.
            </p>
          </div>

          <div className="shrink-0">
            <LiveGatewayPing />
          </div>
        </div>

        {/* Feature Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ARCHITECTURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.tag}
                className="rounded-xl p-5 bg-surface-card border border-surface-border flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-mono text-xs font-semibold ${pillar.badgeClass}`}
                    >
                      {pillar.tag}
                    </span>
                    <Icon className={`w-4 h-4 ${pillar.accentClass}`} />
                  </div>
                  <h3 className="font-semibold text-text-main text-sm">
                    {pillar.title}
                  </h3>
                  <p className="text-text-subtle text-xs mt-2 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
                <div
                  className={`mt-5 pt-3 border-t border-surface-border flex items-center gap-1.5 text-xs font-medium ${pillar.accentClass}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{pillar.footer}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
