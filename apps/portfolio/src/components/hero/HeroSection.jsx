"use client";

// apps/portfolio/src/components/hero/HeroSection.jsx

import {
  ArrowRight,
  Layers,
  Search,
  Code2,
  Activity,
  CreditCard,
  FolderGit2,
} from "lucide-react";

const CORE_PILLARS = [
  {
    icon: Code2,
    title: "Full-Stack MERN & Next.js",
    desc: "End-to-end React, Next.js & Node.js apps",
    accent: "text-brand-primary",
  },
  {
    icon: Activity,
    title: "Real-Time WebSockets & Redis",
    desc: "Live updates, caching & concurrency",
    accent: "text-brand-secondary",
  },
  {
    icon: CreditCard,
    title: "Payment Gateways & Auth",
    desc: "Stripe, JazzCash & Passkeys (WebAuthn)",
    accent: "text-status-success",
  },
  {
    icon: FolderGit2,
    title: "Production-Grade Monorepo",
    desc: "Unified workspaces & CI/CD architecture",
    accent: "text-status-warning",
  },
];

export function HeroSection({ onOpenCommandPalette }) {
  return (
    <section
      id="top"
      className="relative pt-28 sm:pt-36 pb-16 sm:pb-20 border-b border-surface-border bg-surface-app"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col-reverse lg:flex-row lg:items-center lg:justify-between gap-10 lg:gap-12">
          {/* Left: Identity, Bio & CTAs */}
          <div className="flex-1 min-w-0">
            {/* Availability Badge */}
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-surface-border bg-surface-card text-xs font-mono text-text-main mb-6">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Available for Projects &amp; Full-Time Roles</span>
            </div>

            {/* Hero Title */}
            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-text-main max-w-3xl leading-[1.12]">
              Hi, I&apos;m Aimal Khan — Full-Stack Developer (MERN &amp; Next.js)
            </h1>

            {/* Bio / Value Proposition */}
            <p className="mt-5 text-base sm:text-lg text-text-subtle max-w-2xl leading-relaxed">
              Full-stack engineer with 2+ years of hands-on experience building
              high-performance web applications, real-time WebSocket systems,
              and scalable REST APIs. Focused on clean architecture, practical
              solutions, and rapid execution.
            </p>

            {/* Quick CTAs (>= 44px touch targets) */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-black font-semibold text-xs tracking-wide uppercase transition-colors"
              >
                <span>Explore Production Systems</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#topology"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-hover text-text-main font-medium text-xs tracking-wide uppercase transition-colors"
              >
                <Layers className="w-4 h-4 text-brand-secondary" />
                <span>System Architecture</span>
              </a>

              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-lg border border-surface-border bg-surface-app hover:bg-surface-hover text-text-subtle hover:text-text-main font-mono text-xs transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Quick Jump</span>
                <kbd className="px-1.5 py-0.5 rounded bg-surface-card border border-surface-border text-xs text-text-main">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Right: Profile Picture */}
          <div className="shrink-0 flex justify-start lg:justify-end">
            <div className="relative w-36 h-36 sm:w-48 sm:h-48 lg:w-64 lg:h-64 rounded-2xl border border-white/10 bg-surface-card shadow-2xl shadow-black/60 overflow-hidden">
              <img
                src="/aimal_khan.jpg"
                alt="Aimal Khan — Full-Stack Developer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        {/* Hairline Capability Strip */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CORE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl p-4 bg-surface-card border border-surface-border flex items-center gap-3.5"
              >
                <div className="p-2 rounded-lg bg-surface-app border border-surface-border shrink-0">
                  <Icon className={`w-4 h-4 ${item.accent}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-main truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-text-subtle mt-0.5 truncate">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
