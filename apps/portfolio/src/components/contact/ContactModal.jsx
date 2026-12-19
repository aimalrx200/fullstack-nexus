"use client";

// apps/portfolio/src/components/contact/ContactModal.jsx

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "../common/Icons";

export function ContactModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const modalRef = useRef(null);
  const email = "aimal175rx@gmail.com";

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalBodyPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.paddingRight = originalBodyPaddingRight;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const copyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/75 backdrop-blur-md p-4 sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="min-h-full w-full flex items-center justify-center">
        <div
          ref={modalRef}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-2xl bg-surface-card border border-surface-border p-5 sm:p-6 shadow-2xl my-auto"
        >
          {/* Close Button (>= 44px on mobile) */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 rounded-lg border border-surface-border bg-surface-app hover:bg-surface-hover flex items-center justify-center text-text-subtle hover:text-text-main transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header */}
          <div className="mb-5 pr-10">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-primary" />
              <span className="text-xs font-mono uppercase tracking-wider text-brand-primary">
                Open to Opportunities
              </span>
            </div>
            <h2
              id="contact-modal-title"
              className="text-lg sm:text-xl font-semibold text-text-main tracking-tight"
            >
              Direct Contact
            </h2>
            <p className="text-xs text-text-subtle mt-1 leading-relaxed">
              Reach out directly for engineering roles, technical advisory, or
              distributed architecture inquiries.
            </p>
          </div>

          {/* 1-Click Copy Email Card */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-app border border-surface-border mb-3.5">
            <div className="min-w-0 pr-2">
              <span className="block text-xs font-mono text-text-subtle uppercase tracking-wider">
                Primary Email
              </span>
              <span className="block text-xs sm:text-sm font-mono text-text-main truncate mt-0.5">
                {email}
              </span>
            </div>
            <button
              type="button"
              onClick={copyEmail}
              className={`min-h-11 sm:min-h-9 px-3.5 rounded-lg text-xs font-mono transition-colors shrink-0 cursor-pointer ${
                copied
                  ? "bg-brand-primary/20 text-brand-primary border border-brand-primary/30"
                  : "bg-surface-hover hover:bg-surface-border text-text-main border border-surface-border"
              }`}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>

          {/* Channels */}
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <a
              href="https://github.com/aimalrx200"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 min-h-11 px-3 rounded-xl bg-surface-app border border-surface-border hover:bg-surface-hover text-xs font-mono text-text-subtle hover:text-text-main transition-colors"
            >
              <GithubIcon className="w-4 h-4" />
              <span>GitHub ↗</span>
            </a>
            <a
              href="https://www.linkedin.com/in/aimalrx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 min-h-11 px-3 rounded-xl bg-surface-app border border-surface-border hover:bg-surface-hover text-xs font-mono text-text-subtle hover:text-text-main transition-colors"
            >
              <LinkedinIcon className="w-4 h-4" />
              <span>LinkedIn ↗</span>
            </a>
          </div>

          {/* Native Mail Client Action */}
          <a
            href={`mailto:${email}?subject=Engineering%20Inquiry`}
            className="w-full min-h-11 flex items-center justify-center py-2.5 rounded-xl bg-text-main text-surface-app font-medium text-xs hover:opacity-90 transition-opacity cursor-pointer"
          >
            Compose Email in Client ↗
          </a>

          <p className="text-center text-xs font-mono text-text-subtle mt-4">
            Press{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-surface-app border border-surface-border text-xs text-text-main">
              ESC
            </kbd>{" "}
            or click outside to dismiss
          </p>
        </div>
      </div>
    </div>
  );
}
