"use client";

// apps/portfolio/src/components/concepts/bento/BentoProjectCard.jsx

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useLivePing } from "../use-live-ping";
import { SpotlightCard } from "./SpotlightCard";

export function BentoProjectCard({ project, index, className = "" }) {
  const ping = useLivePing(project.links.liveDemo);

  return (
    <SpotlightCard
      as="article"
      index={index}
      className={`flex flex-col ${className}`}
    >
      <div className="relative m-3 mb-0 aspect-[16/9] overflow-hidden rounded-2xl border border-bento-fg/10">
        <Image
          src={project.image}
          alt={`${project.name} interface preview`}
          fill
          sizes="(min-width: 768px) 520px, 100vw"
          className="object-cover object-top transition-transform duration-500 group-hover/spot:scale-[1.03]"
        />
        <span
          className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-bento-bg/85 px-2.5 py-1 text-[11px] tabular-nums text-bento-fg backdrop-blur"
          aria-live="polite"
        >
          <span
            className={`size-1.5 rounded-full ${ping.status === "online" ? "bg-bento-amber" : "bg-bento-muted"}`}
            aria-hidden="true"
          />
          {ping.ms != null ? `Live · ${ping.ms}ms` : "Checking"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-bento-muted">{project.category}</p>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {project.name}
            </h2>
          </div>
          <a
            href={project.links.liveDemo}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${project.name} live demo`}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-bento-fg/10 transition-colors hover:bg-bento-amber hover:text-bento-bg"
          >
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </a>
        </div>
        <p className="text-pretty text-sm leading-relaxed text-bento-muted">
          {project.tagline}
        </p>
        <ul className="mt-auto flex flex-wrap gap-2" aria-label="Highlights">
          {project.architectureHighlights.slice(0, 3).map((h) => (
            <li
              key={h.title}
              className="rounded-full bg-bento-raised px-3 py-1 text-xs text-bento-fg/85"
            >
              {h.title}
            </li>
          ))}
        </ul>
      </div>
    </SpotlightCard>
  );
}
