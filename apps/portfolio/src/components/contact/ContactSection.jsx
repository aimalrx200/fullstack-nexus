"use client";

// apps/portfolio/src/components/contact/ContactSection.jsx

import { Mail, ArrowUpRight } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "../common/Icons";

export function ContactSection({ onOpenContactModal }) {
  return (
    <section id="contact" className="py-16 sm:py-24 bg-surface-app">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <span className="inline-block font-mono text-xs uppercase tracking-widest text-brand-primary mb-2">
          Direct Channels
        </span>

        <h2 className="text-2xl sm:text-4xl font-bold text-text-main tracking-tight">
          Let&apos;s build something great together.
        </h2>

        <p className="mt-3 text-sm sm:text-base text-text-subtle max-w-xl mx-auto leading-relaxed">
          Open to full-stack developer roles, freelance projects, and
          product engineering collaborations.
        </p>

        {/* Contact Links (>= 44px touch targets) */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs">
          <button
            type="button"
            onClick={onOpenContactModal}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-brand-primary text-black font-semibold uppercase tracking-wider hover:bg-brand-primary-hover transition-colors cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>Open Contact Card</span>
          </button>

          <a
            href="https://github.com/aimalrx200"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-text-main font-semibold uppercase tracking-wider hover:bg-surface-hover hover:border-text-subtle/50 transition-colors"
          >
            <GithubIcon className="w-4 h-4" />
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-text-subtle" />
          </a>

          <a
            href="https://www.linkedin.com/in/aimalrx"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl border border-surface-border bg-surface-card text-text-main font-semibold uppercase tracking-wider hover:bg-surface-hover hover:border-text-subtle/50 transition-colors"
          >
            <LinkedinIcon className="w-4 h-4" />
            <span>LinkedIn</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-text-subtle" />
          </a>
        </div>

        <div className="mt-8 inline-flex items-center gap-2 text-xs font-mono text-text-subtle">
          <span className="w-2 h-2 rounded-full bg-status-success" />
          <span>Typically responds within 24 hours</span>
        </div>
      </div>
    </section>
  );
}
