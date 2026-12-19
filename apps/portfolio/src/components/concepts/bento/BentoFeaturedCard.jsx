"use client";

// apps/portfolio/src/components/concepts/bento/BentoFeaturedCard.jsx

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { useLivePing } from "../use-live-ping";
import { SpotlightCard } from "./SpotlightCard";

export function BentoFeaturedCard({ project }) {
  const ping = useLivePing(project.links.liveDemo);

  return (
    <SpotlightCard
      as="article"
      index={3}
      className="grid grid-cols-1 lg:grid-cols-5"
    >
      <div className="flex flex-col gap-6 p-7 sm:p-9 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-bento-amber px-3 py-1 text-xs font-medium text-bento-bg">
            Featured
          </span>
          <span className="rounded-full border border-bento-fg/10 px-3 py-1 text-xs text-bento-muted">
            {project.category}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {project.name}
          </h2>
          <p className="text-pretty leading-relaxed text-bento-muted">
            {project.tagline}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex items-center justify-between rounded-2xl bg-bento-raised px-4 py-3">
            <dt className="text-xs text-bento-muted">Live response time</dt>
            <dd className="flex items-center gap-2 font-display text-lg font-semibold tabular-nums" aria-live="polite">
              <span
                className={`size-2 rounded-full ${
                  ping.status === "online" ? "bg-bento-amber" : "bg-bento-muted"
                }`}
                aria-hidden="true"
              />
              {ping.ms != null ? `${ping.ms}ms` : ping.status === "measuring" ? "measuring…" : "offline"}
            </dd>
          </div>
          {project.metrics.map((metric) => (
            <div key={metric.label} className="flex flex-col gap-1 rounded-2xl bg-bento-raised px-4 py-3">
              <dt className="text-xs text-bento-muted">{metric.label}</dt>
              <dd className="text-sm font-medium">{metric.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex flex-wrap gap-2">
          <a
            href={project.links.liveDemo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-bento-fg px-4 py-2 text-sm font-medium text-bento-bg transition-transform hover:scale-[1.03]"
          >
            Try the live demo
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
          <a
            href={project.links.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-bento-fg/10 px-4 py-2 text-sm text-bento-fg transition-colors hover:bg-bento-raised"
          >
            <GithubIcon className="size-4" />
            Source
          </a>
        </div>
      </div>

      <div className="relative flex flex-col justify-end gap-4 p-4 sm:p-6 lg:col-span-3">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-bento-fg/10 transition-transform duration-500 group-hover/spot:scale-[1.01]">
          <Image
            src={project.image}
            alt={`${project.name} storefront preview`}
            fill
            priority
            sizes="(min-width: 1024px) 640px, 100vw"
            className="object-cover object-top"
          />
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Tech stack">
          {project.techStack.map((tech) => (
            <li
              key={tech}
              className="rounded-full border border-bento-fg/10 bg-bento-raised px-3 py-1 text-xs text-bento-muted"
            >
              {tech}
            </li>
          ))}
        </ul>
      </div>
    </SpotlightCard>
  );
}
