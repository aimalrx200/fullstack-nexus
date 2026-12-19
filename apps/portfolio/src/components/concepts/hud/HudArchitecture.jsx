"use client";

// apps/portfolio/src/components/concepts/hud/HudArchitecture.jsx

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ARCHITECTURES, PROJECTS } from "../concept-content";

export function HudArchitecture() {
  const [activeId, setActiveId] = useState(PROJECTS[0].id);
  const project = PROJECTS.find((p) => p.id === activeId);
  const arch = ARCHITECTURES[activeId];

  return (
    <section
      id="hud-arch"
      aria-labelledby="hud-arch-title"
      className="border border-hud-line bg-hud-panel"
    >
      <div className="flex flex-col gap-3 border-b border-hud-line px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          id="hud-arch-title"
          className="font-hud text-xs uppercase tracking-widest"
        >
          architecture.visualizer
        </h2>
        <div
          role="tablist"
          aria-label="Select system"
          className="flex gap-1 font-hud text-xs"
        >
          {PROJECTS.map((p) => {
            const selected = p.id === activeId;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="hud-arch-panel"
                onClick={() => setActiveId(p.id)}
                className={`border px-3 py-1.5 transition-colors ${
                  selected
                    ? "border-hud-cyan bg-hud-cyan/10 text-hud-cyan"
                    : "border-hud-line text-hud-dim hover:text-hud-fg"
                }`}
              >
                {p.code}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="hud-arch-panel"
        role="tabpanel"
        className="grid grid-cols-1 lg:grid-cols-2"
      >
        <TerminalLog key={activeId} project={project} lines={arch.log} />
        <TopologyGraph key={`${activeId}-graph`} arch={arch} />
      </div>

      <div className="flex flex-col gap-3 border-t border-hud-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-pretty text-sm leading-relaxed text-hud-fg/80">
          <span className="text-hud-fg">{project.name}</span>
          {" — "}
          {project.subtitle}
        </p>
        <a
          href={project.links.liveDemo}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-hud text-xs text-hud-green hover:underline"
        >
          open live system
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function TerminalLog({ project, lines }) {
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setVisible((v) => {
        if (v >= lines.length) {
          clearInterval(timer);
          return v;
        }
        return v + 1;
      });
    }, 380);
    return () => clearInterval(timer);
  }, [lines.length]);

  return (
    <div className="flex min-h-72 flex-col gap-1.5 border-b border-hud-line bg-hud-bg p-5 font-hud text-[13px] leading-relaxed lg:border-b-0 lg:border-r">
      <p className="text-hud-fg">
        <span className="text-hud-green">aimal@nexus</span>
        <span className="text-hud-dim">:~$ </span>
        nexus inspect {project.code}
      </p>
      {lines.slice(0, visible).map((line, i) => (
        <p key={line} className="text-hud-fg/75">
          <span className="text-hud-dim">{`[${String(i + 1).padStart(2, "0")}] `}</span>
          <span className="text-hud-cyan">ok</span> {line}
        </p>
      ))}
      {visible >= lines.length && (
        <p className="text-hud-green">
          {`✓ ${project.techStack.length} components healthy · status: ${project.status.toLowerCase()}`}
        </p>
      )}
      <span
        className="mt-1 inline-block h-4 w-2 animate-caret bg-hud-green"
        aria-hidden="true"
      />
    </div>
  );
}

function TopologyGraph({ arch }) {
  const [focus, setFocus] = useState(null);
  const nodes = [arch.client, arch.api, ...arch.services];
  const focused = focus != null ? nodes[focus] : null;

  return (
    <div className="flex flex-col items-center gap-0 p-5">
      <Node node={arch.client} tier="client" index={0} focus={focus} onFocus={setFocus} />
      <Wire />
      <Node node={arch.api} tier="gateway" index={1} focus={focus} onFocus={setFocus} />
      <Wire />
      <div className="w-full border-t border-hud-line" aria-hidden="true" />
      <ul className="grid w-full grid-cols-2 gap-2 pt-3 sm:grid-cols-4">
        {arch.services.map((service, i) => (
          <li key={service.label}>
            <Node
              node={service}
              tier="service"
              index={i + 2}
              focus={focus}
              onFocus={setFocus}
              compact
            />
          </li>
        ))}
      </ul>
      <p className="mt-4 h-5 w-full text-center font-hud text-[11px] text-hud-dim" aria-live="polite">
        {focused ? `${focused.label} → ${focused.tech}` : "hover or focus a node to inspect"}
      </p>
    </div>
  );
}

function Node({ node, tier, index, focus, onFocus, compact = false }) {
  const isFocused = focus === index;
  return (
    <button
      type="button"
      onMouseEnter={() => onFocus(index)}
      onMouseLeave={() => onFocus(null)}
      onFocus={() => onFocus(index)}
      onBlur={() => onFocus(null)}
      className={`flex w-full flex-col items-start gap-0.5 border px-3 py-2 text-left transition-colors ${
        compact ? "" : "sm:w-64"
      } ${
        isFocused
          ? "border-hud-green bg-hud-green/10"
          : "border-hud-line bg-hud-bg hover:border-hud-cyan"
      }`}
    >
      <span className="font-hud text-[10px] uppercase tracking-widest text-hud-dim">
        {tier}
      </span>
      <span className="text-sm text-hud-fg">{node.label}</span>
      {!compact && <span className="font-hud text-[11px] text-hud-cyan">{node.tech}</span>}
    </button>
  );
}

function Wire() {
  return (
    <span
      aria-hidden="true"
      className="block h-8 w-px animate-hud-flow bg-[linear-gradient(to_bottom,var(--color-hud-green)_50%,transparent_50%)] bg-[length:1px_12px]"
    />
  );
}
