"use client";

// apps/portfolio/src/components/concepts/hud/HudConcept.jsx

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Terminal } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { PROFILE, SKILLS } from "../concept-content";
import { useCopy } from "../use-copy";
import { HudHealthPanel } from "./HudHealthPanel";
import { HudArchitecture } from "./HudArchitecture";

const LEVEL_RANK = { Intermediate: 1, Advanced: 2, Expert: 3 };

export function HudConcept() {
  return (
    <div className="min-h-dvh bg-hud-bg font-body text-hud-fg">
      <HudStatusStrip />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
        <section
          aria-labelledby="hud-hero-title"
          className="grid grid-cols-1 gap-6 lg:grid-cols-5"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col justify-between gap-8 border border-hud-line bg-hud-panel p-6 sm:p-8 lg:col-span-3"
          >
            <div className="flex flex-col gap-5">
              <p className="font-hud text-xs uppercase tracking-widest text-hud-green">
                {"> operator.profile --verbose"}
              </p>
              <h1
                id="hud-hero-title"
                className="font-hud text-4xl font-bold tracking-tight text-balance sm:text-5xl"
              >
                {PROFILE.name}
                <span className="block text-hud-dim">
                  {"// systems & full-stack"}
                </span>
              </h1>
              <p className="max-w-xl text-pretty leading-relaxed text-hud-fg/80">
                I architect distributed, security-first platforms — token-rotating
                auth, AEAD-encrypted vaults, real-time event channels — and ship
                them with production-grade frontends.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 font-hud text-sm">
              <a
                href="#hud-arch"
                className="inline-flex items-center gap-2 border border-hud-green bg-hud-green px-4 py-2 font-medium text-hud-bg transition-opacity hover:opacity-90"
              >
                <Terminal className="size-4" aria-hidden="true" />
                inspect systems
              </a>
              <a
                href={PROFILE.repo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-hud-line px-4 py-2 text-hud-fg transition-colors hover:border-hud-cyan hover:text-hud-cyan"
              >
                <GithubIcon className="size-4" />
                fullstack-nexus
              </a>
            </div>
          </motion.div>
          <div className="lg:col-span-2">
            <HudHealthPanel />
          </div>
        </section>

        <HudArchitecture />
        <HudCapabilityMatrix />
        <HudContact />
      </main>
    </div>
  );
}

function HudStatusStrip() {
  return (
    <div className="border-b border-hud-line bg-hud-panel">
      <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-4 px-4 font-hud text-[11px] uppercase tracking-wider text-hud-dim sm:px-6">
        <span className="text-hud-fg">aimal.khan</span>
        <nav aria-label="Primary" className="hidden items-center gap-5 sm:flex">
          <a href="#hud-arch" className="hover:text-hud-cyan">
            architecture
          </a>
          <a href="#hud-matrix" className="hover:text-hud-cyan">
            capabilities
          </a>
          <a href="#hud-contact" className="hover:text-hud-cyan">
            contact
          </a>
        </nav>
        <UtcClock />
      </div>
    </div>
  );
}

function UtcClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="tabular-nums" aria-label="Current UTC time">
      {now ? `${now.toISOString().slice(11, 19)} UTC` : "--:--:-- UTC"}
    </span>
  );
}

function HudCapabilityMatrix() {
  return (
    <section
      id="hud-matrix"
      aria-labelledby="hud-matrix-title"
      className="border border-hud-line bg-hud-panel"
    >
      <div className="flex items-center justify-between border-b border-hud-line px-5 py-3">
        <h2
          id="hud-matrix-title"
          className="font-hud text-xs uppercase tracking-widest text-hud-fg"
        >
          capability.matrix
        </h2>
        <p className="font-hud text-[11px] text-hud-dim">
          {"[■■■] expert  [■■□] advanced  [■□□] intermediate"}
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2">
        {SKILLS.map((category, i) => (
          <div
            key={category.name}
            className={`flex flex-col gap-3 p-5 ${i % 2 === 0 ? "md:border-r" : ""} ${
              i < 2 ? "border-b" : i === 2 ? "border-b md:border-b-0" : ""
            } border-hud-line`}
          >
            <h3 className="font-hud text-xs uppercase tracking-wider text-hud-cyan">
              {category.name}
            </h3>
            <ul className="flex flex-col gap-2">
              {category.skills.map((skill) => {
                const rank = LEVEL_RANK[skill.level] ?? 1;
                return (
                  <li
                    key={skill.name}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-hud-fg/85">{skill.name}</span>
                    <span
                      className="flex shrink-0 gap-1"
                      role="img"
                      aria-label={skill.level}
                    >
                      {[1, 2, 3].map((n) => (
                        <span
                          key={n}
                          className={`h-2 w-4 ${n <= rank ? "bg-hud-green" : "bg-hud-line"}`}
                        />
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function HudContact() {
  const { copied, copy } = useCopy();
  return (
    <section
      id="hud-contact"
      aria-labelledby="hud-contact-title"
      className="flex flex-col gap-4 border border-hud-line bg-hud-panel p-6 font-hud sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <h2 id="hud-contact-title" className="text-sm text-hud-green">
          {"$ open-channel --to aimal"}
        </h2>
        <p className="text-sm text-hud-fg">{PROFILE.email}</p>
      </div>
      <div className="flex gap-3 text-sm">
        <button
          type="button"
          onClick={() => copy(PROFILE.email)}
          className="inline-flex items-center gap-2 border border-hud-line px-4 py-2 transition-colors hover:border-hud-cyan hover:text-hud-cyan"
        >
          {copied ? (
            <Check className="size-4 text-hud-green" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "copied" : "copy"}
        </button>
        <a
          href={`mailto:${PROFILE.email}?subject=Engineering%20Inquiry`}
          className="border border-hud-green bg-hud-green px-4 py-2 font-medium text-hud-bg transition-opacity hover:opacity-90"
        >
          transmit
        </a>
      </div>
    </section>
  );
}
