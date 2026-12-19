"use client";

// apps/portfolio/src/components/concepts/minimal/MinimalProjectCard.jsx

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { useLivePing } from "../use-live-ping";

export function MinimalProjectCard({ project, index }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ delay: index * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="group grid grid-cols-1 overflow-hidden rounded-xl border border-lin-line bg-lin-raised transition-colors hover:border-lin-muted/30 md:grid-cols-5"
    >
      <div className="relative aspect-[16/10] border-b border-lin-line md:col-span-2 md:aspect-auto md:border-b-0 md:border-r">
        <Image
          src={project.image}
          alt={`${project.name} interface preview`}
          fill
          sizes="(min-width: 768px) 400px, 100vw"
          className="object-cover object-top opacity-90 transition-opacity group-hover:opacity-100"
        />
      </div>

      <div className="flex flex-col gap-5 p-6 md:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-lin-muted">{project.category}</p>
          <LiveStatusBadge url={project.links.liveDemo} />
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-xl font-semibold tracking-tight">{project.name}</h3>
          <p className="text-pretty text-sm leading-relaxed text-lin-muted">
            {project.tagline}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-lin-line pt-5">
          {project.metrics.map((metric) => (
            <div key={metric.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-lin-muted">{metric.label}</dt>
              <dd className="text-sm text-lin-fg">{metric.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-1.5" aria-label="Tech stack">
            {project.techStack.slice(0, 4).map((tech) => (
              <li
                key={tech}
                className="rounded border border-lin-line px-1.5 py-0.5 text-[11px] text-lin-muted"
              >
                {tech}
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-4 text-sm">
            <a
              href={project.links.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-lin-muted transition-colors hover:text-lin-fg"
            >
              <GithubIcon className="size-4" />
              Source
            </a>
            <a
              href={project.links.liveDemo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-lin-fg"
            >
              Live demo
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function LiveStatusBadge({ url }) {
  const { status, ms } = useLivePing(url);
  const label =
    status === "measuring"
      ? "Checking"
      : status === "online"
        ? `Live · ${ms}ms`
        : "Unreachable";

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-lin-line px-2 py-0.5 text-[11px] tabular-nums text-lin-muted"
      aria-live="polite"
    >
      <span className="relative flex size-1.5">
        {status === "online" && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-lin-live opacity-60" />
        )}
        <span
          className={`relative inline-flex size-1.5 rounded-full ${
            status === "online" ? "bg-lin-live" : "bg-lin-muted"
          }`}
        />
      </span>
      {label}
    </span>
  );
}
