"use client";

// apps/portfolio/src/components/projects/ProjectRegistryGrid.jsx

import { useMemo } from "react";
import { PROJECTS_REGISTRY } from "../../data/projects.data";
import { ExternalLink, ArrowRight, CheckCircle2 } from "lucide-react";
import { GithubIcon } from "../common/Icons";

const PREVIEW_IMAGES = {
  "nexus-commerce": {
    src: "/projects-preview-images/nexus-commerce.webp",
    alt: "Nexus Commerce live storefront and order tracking interface",
  },
  "key-vault-manager": {
    src: "/projects-preview-images/key-vault.webp",
    alt: "Key Vault Manager secrets and audit log dashboard",
  },
  "nexus-ats": {
    src: "/projects-preview-images/nexus-ats.webp",
    alt: "Nexus ATS talent pipeline and Kanban interface",
  },
};

export function ProjectRegistryGrid({ onOpenDeepDive }) {
  const projects = useMemo(() => {
    const list = Array.isArray(PROJECTS_REGISTRY) ? PROJECTS_REGISTRY : [];
    return list.filter((p) => Boolean(PREVIEW_IMAGES[p.id]));
  }, []);

  const [heroProject, ...secondaryProjects] = projects;

  return (
    <section
      id="projects"
      className="py-16 sm:py-20 border-b border-surface-border bg-surface-app"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="mb-10 sm:mb-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <span className="inline-block font-mono text-xs uppercase tracking-widest text-brand-primary mb-2">
              Production Systems
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-text-main tracking-tight">
              Featured Engineering
            </h2>
            <p className="text-sm text-text-subtle mt-2 max-w-2xl leading-relaxed">
              Three full-stack applications deployed from this monorepo,
              complete with 1-click evaluator access and live telemetry.
            </p>
          </div>
          <span className="font-mono text-xs text-text-subtle shrink-0">
            03 LIVE DEPLOYMENTS
          </span>
        </div>

        {/* Asymmetric Bento-Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Primary Hero Card: Nexus Commerce (Full 2-Column Span) */}
          {heroProject && (
            <article className="lg:col-span-2 rounded-2xl bg-surface-card border border-surface-border hover:border-text-subtle/40 transition-colors overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Visual Preview */}
              <div className="lg:col-span-6 bg-[#0a0a0d] border-b lg:border-b-0 lg:border-r border-surface-border overflow-hidden">
                <div className="aspect-video lg:h-full w-full overflow-hidden group">
                  <img
                    src={PREVIEW_IMAGES[heroProject.id].src}
                    alt={PREVIEW_IMAGES[heroProject.id].alt}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </div>

              {/* Right: Architecture & Actions */}
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-xs bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
                      {heroProject.badge}
                    </span>
                    <span className="font-mono text-xs text-text-subtle">
                      {heroProject.category}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight">
                    {heroProject.title}
                  </h3>
                  <p className="text-sm text-text-subtle mt-2.5 leading-relaxed">
                    {heroProject.tagline}
                  </p>

                  {/* Metrics Strip */}
                  {heroProject.metrics?.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      {heroProject.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="p-2.5 rounded-lg bg-surface-app border border-surface-border"
                        >
                          <span className="block font-mono text-xs text-text-subtle">
                            {m.label}
                          </span>
                          <span className="block text-xs font-semibold text-text-main mt-0.5 truncate">
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Top 3 Highlights */}
                  {heroProject.architectureHighlights?.length > 0 && (
                    <div className="mt-5 space-y-2">
                      {heroProject.architectureHighlights
                        .slice(0, 3)
                        .map((item) => (
                          <div
                            key={item.title}
                            className="flex items-start gap-2 text-xs text-text-main"
                          >
                            <CheckCircle2 className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                            <span className="leading-relaxed">
                              <strong>{item.title}:</strong>{" "}
                              <span className="text-text-subtle">
                                {item.desc}
                              </span>
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Tech Stack & Actions */}
                <div className="mt-6 pt-5 border-t border-surface-border">
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {heroProject.techStack?.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 rounded-md bg-surface-app border border-surface-border font-mono text-xs text-text-subtle"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenDeepDive?.(heroProject)}
                      className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg border border-surface-border bg-surface-app hover:bg-surface-hover text-text-main text-xs font-medium transition-colors cursor-pointer"
                    >
                      <span>Inspect Architecture</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-2.5 ml-auto">
                      <a
                        href={heroProject.links.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-text-subtle hover:text-text-main hover:bg-surface-hover text-xs font-medium transition-colors"
                      >
                        <GithubIcon className="w-4 h-4" />
                        <span>Source</span>
                      </a>

                      <a
                        href={heroProject.links.liveDemo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-black font-semibold text-xs transition-colors"
                      >
                        <span>Live Demo</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Secondary Bento Cards: Key Vault Manager & Nexus ATS */}
          {secondaryProjects.map((project) => (
            <article
              key={project.id}
              className="rounded-2xl bg-surface-card border border-surface-border hover:border-text-subtle/40 transition-colors overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Preview Image */}
                <div className="aspect-video w-full bg-[#0a0a0d] border-b border-surface-border overflow-hidden group">
                  <img
                    src={PREVIEW_IMAGES[project.id].src}
                    alt={PREVIEW_IMAGES[project.id].alt}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                {/* Card Body */}
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-xs bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
                      {project.badge}
                    </span>
                    <span className="font-mono text-xs text-text-subtle">
                      {project.category}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-text-main tracking-tight">
                    {project.title}
                  </h3>
                  <p className="text-sm text-text-subtle mt-2 leading-relaxed">
                    {project.tagline}
                  </p>

                  {project.architectureHighlights?.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {project.architectureHighlights
                        .slice(0, 2)
                        .map((item) => (
                          <div
                            key={item.title}
                            className="flex items-start gap-2 text-xs text-text-main"
                          >
                            <CheckCircle2 className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                            <span className="leading-relaxed">
                              <strong>{item.title}:</strong>{" "}
                              <span className="text-text-subtle">
                                {item.desc}
                              </span>
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer */}
              <div className="px-6 pb-6 pt-4 border-t border-surface-border">
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {project.techStack?.slice(0, 6).map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md bg-surface-app border border-surface-border font-mono text-xs text-text-subtle"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenDeepDive?.(project)}
                    className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg border border-surface-border bg-surface-app hover:bg-surface-hover text-text-main text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>Architecture</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2 ml-auto">
                    <a
                      href={project.links.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-text-subtle hover:text-text-main hover:bg-surface-hover text-xs font-medium transition-colors"
                    >
                      <GithubIcon className="w-4 h-4" />
                      <span>Source</span>
                    </a>

                    <a
                      href={project.links.liveDemo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-black font-semibold text-xs transition-colors"
                    >
                      <span>Live Demo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
