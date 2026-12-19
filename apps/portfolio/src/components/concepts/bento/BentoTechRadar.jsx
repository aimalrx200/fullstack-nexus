"use client";

// apps/portfolio/src/components/concepts/bento/BentoTechRadar.jsx

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SKILLS } from "../concept-content";
import { SpotlightCard } from "./SpotlightCard";

const RING_RADIUS = { Expert: 0.26, Advanced: 0.58, Intermediate: 0.86 };
const TAB_LABELS = ["Systems", "Security", "Frontend", "Cloud & DevOps"];

function plot(skills) {
  return skills.map((skill, i) => {
    const angle = (i / skills.length) * Math.PI * 2 - Math.PI / 2 + 0.35;
    const r = (RING_RADIUS[skill.level] ?? 0.86) * 50;
    return {
      ...skill,
      left: 50 + Math.cos(angle) * r,
      top: 50 + Math.sin(angle) * r,
    };
  });
}

export function BentoTechRadar() {
  const [tab, setTab] = useState(0);
  const [hovered, setHovered] = useState(null);
  const category = SKILLS[tab];
  const points = plot(category.skills);

  return (
    <SpotlightCard
      as="section"
      index={6}
      aria-labelledby="bento-radar-title"
      className="flex flex-col gap-6 p-6 sm:p-9"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-2">
          <h2
            id="bento-radar-title"
            className="font-display text-3xl font-semibold tracking-tight"
          >
            Tech radar
          </h2>
          <p className="text-sm text-bento-muted">
            Closer to the centre means deeper production experience.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Skill categories"
          className="isolate flex flex-wrap gap-1 rounded-full border border-bento-fg/10 bg-bento-raised p-1"
        >
          {SKILLS.map((c, i) => (
            <button
              key={c.name}
              type="button"
              role="tab"
              aria-selected={tab === i}
              aria-controls="bento-radar-panel"
              onClick={() => {
                setTab(i);
                setHovered(null);
              }}
              className={`relative rounded-full px-4 py-1.5 text-sm transition-colors ${
                tab === i ? "text-bento-bg" : "text-bento-muted hover:text-bento-fg"
              }`}
            >
              {tab === i && (
                <motion.span
                  layoutId="bento-radar-pill"
                  className="absolute inset-0 -z-10 rounded-full bg-bento-amber"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              {TAB_LABELS[i] ?? c.name}
            </button>
          ))}
        </div>
      </div>

      <div
        id="bento-radar-panel"
        role="tabpanel"
        className="grid grid-cols-1 items-center gap-8 md:grid-cols-2"
      >
        <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden="true">
          {[0.86, 0.58, 0.26].map((r) => (
            <span
              key={r}
              className="absolute rounded-full border border-bento-fg/10"
              style={{
                inset: `${50 - r * 50}%`,
              }}
            />
          ))}
          <span className="absolute left-1/2 top-0 h-full w-px bg-bento-fg/5" />
          <span className="absolute left-0 top-1/2 h-px w-full bg-bento-fg/5" />
          <AnimatePresence mode="popLayout">
            {points.map((p, i) => (
              <motion.span
                key={`${tab}-${p.name}`}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: hovered === i ? 1.6 : 1 }}
                exit={{ opacity: 0, scale: 0 }}
                transition={{ delay: hovered === null ? i * 0.04 : 0 }}
                className={`absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ${
                  hovered === i
                    ? "bg-bento-amber ring-bento-amber/25"
                    : "bg-bento-fg ring-bento-fg/10"
                }`}
                style={{ left: `${p.left}%`, top: `${p.top}%` }}
              />
            ))}
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-4">
          <p className="text-pretty leading-relaxed text-bento-muted">
            {category.description}
          </p>
          <ul className="flex flex-col gap-1">
            {category.skills.map((skill, i) => (
              <li key={skill.name}>
                <button
                  type="button"
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(i)}
                  onBlur={() => setHovered(null)}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    hovered === i ? "bg-bento-raised" : ""
                  }`}
                >
                  <span>{skill.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${
                      skill.level === "Expert"
                        ? "bg-bento-amber/15 text-bento-amber"
                        : "bg-bento-raised text-bento-muted"
                    }`}
                  >
                    {skill.level}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SpotlightCard>
  );
}
