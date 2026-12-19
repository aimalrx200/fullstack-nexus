"use client";

// apps/portfolio/src/components/projects/VaultDeepDiveModal.jsx

import { useEffect } from "react";
import { X, Sparkles, ExternalLink, CheckCircle2 } from "lucide-react";
import { GithubIcon } from "../common/Icons";

export function VaultDeepDiveModal({ isOpen, onClose, project }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = origOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deep-dive-modal-title"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-surface-card border border-surface-border rounded-2xl shadow-2xl p-6 sm:p-7 text-text-main space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-surface-border gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full font-mono text-xs font-medium uppercase bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                {project.badge || "Live Showcase"}
              </span>
              {project.category && (
                <span className="font-mono text-xs text-text-subtle">
                  {project.category}
                </span>
              )}
            </div>
            <h3
              id="deep-dive-modal-title"
              className="font-bold text-lg sm:text-xl text-text-main tracking-tight"
            >
              {project.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center rounded-lg text-text-subtle hover:text-text-main hover:bg-surface-hover transition-colors cursor-pointer shrink-0"
            aria-label="Close Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Project Metrics Grid */}
        {project.metrics?.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {project.metrics.map((item, idx) => (
              <div
                key={idx}
                className="p-3 bg-surface-app rounded-xl border border-surface-border"
              >
                <span className="font-mono text-text-subtle text-xs block">
                  {item.label}
                </span>
                <span className="text-text-main font-semibold text-xs mt-1 block truncate">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Overview Narrative */}
        <div className="space-y-1.5">
          <h4 className="font-mono font-semibold text-text-subtle text-xs uppercase tracking-wider">
            System Overview
          </h4>
          <p className="text-text-subtle text-sm leading-relaxed">
            {project.tagline || project.description}
          </p>
        </div>

        {/* 1-Click Demo Notice */}
        {project.demoCredentials?.description && (
          <div className="p-3.5 rounded-xl border border-brand-primary/25 bg-brand-primary/10 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <p className="text-xs text-text-main leading-relaxed">
              <strong>Quick Evaluation:</strong>{" "}
              {project.demoCredentials.description}
            </p>
          </div>
        )}

        {/* Key Features List */}
        {project.architectureHighlights?.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-mono font-semibold text-text-subtle text-xs uppercase tracking-wider">
              Architecture &amp; Capabilities
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {project.architectureHighlights.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-app border border-surface-border flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-xs text-text-main">
                      {item.title}
                    </p>
                    <p className="text-xs text-text-subtle mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Technologies Used */}
        {project.techStack?.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-mono font-semibold text-text-subtle text-xs uppercase tracking-wider">
              Built With
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-1 rounded-md bg-surface-app border border-surface-border font-mono text-xs text-text-subtle"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-surface-border">
          {project.links?.liveDemo && (
            <a
              href={project.links.liveDemo}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-11 py-2.5 rounded-xl bg-brand-primary text-black font-semibold text-center text-xs hover:bg-brand-primary-hover transition-colors flex items-center justify-center gap-2"
            >
              <span>Launch Live App</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          {project.links?.github && (
            <a
              href={project.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-11 py-2.5 rounded-xl border border-surface-border bg-surface-hover text-text-main font-semibold text-center text-xs hover:border-text-subtle transition-colors flex items-center justify-center gap-2"
            >
              <GithubIcon className="w-4 h-4" />
              <span>View Source</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
