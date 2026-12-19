"use client";

// apps/portfolio/src/components/concepts/bento/ContactDrawer.jsx

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Briefcase, Check, Copy, Handshake, MessageCircle, X } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { PROFILE } from "../concept-content";
import { useCopy } from "../use-copy";

const QUICK_ACTIONS = [
  {
    icon: Briefcase,
    title: "Hiring for a role",
    detail: "Senior full-stack or systems position",
    subject: "Role opportunity",
  },
  {
    icon: Handshake,
    title: "Project collaboration",
    detail: "Build or scale a product together",
    subject: "Project collaboration",
  },
  {
    icon: MessageCircle,
    title: "Just saying hi",
    detail: "Questions about the work or the stack",
    subject: "Hello from your portfolio",
  },
];

export function ContactDrawer({ open, onClose }) {
  const closeRef = useRef(null);
  const { copied, copy } = useCopy();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.button
            type="button"
            aria-label="Close contact drawer"
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 bg-bento-bg/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col gap-6 overflow-y-auto border-l border-bento-fg/10 bg-bento-card p-6 font-body text-bento-fg sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  id="contact-drawer-title"
                  className="font-display text-2xl font-semibold tracking-tight"
                >
                  {"Let's build something"}
                </h2>
                <p className="text-sm text-bento-muted">
                  Pick a reason and your email client opens pre-filled.
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-bento-fg/10 transition-colors hover:bg-bento-raised"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="flex flex-col gap-2">
              {QUICK_ACTIONS.map(({ icon: Icon, title, detail, subject }, i) => (
                <motion.li
                  key={title}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + i * 0.05 }}
                >
                  <a
                    href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}`}
                    className="group flex items-center gap-4 rounded-2xl border border-bento-fg/10 bg-bento-raised p-4 transition-colors hover:border-bento-amber/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-bento-bg text-bento-amber">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="flex flex-1 flex-col">
                      <span className="text-sm font-medium">{title}</span>
                      <span className="text-xs text-bento-muted">{detail}</span>
                    </span>
                    <ArrowUpRight
                      className="size-4 text-bento-muted transition-colors group-hover:text-bento-amber"
                      aria-hidden="true"
                    />
                  </a>
                </motion.li>
              ))}
            </ul>

            <div className="mt-auto flex flex-col gap-3 border-t border-bento-fg/10 pt-6">
              <button
                type="button"
                onClick={() => copy(PROFILE.email)}
                className="flex items-center justify-between rounded-2xl bg-bento-bg px-4 py-3 text-sm transition-colors hover:bg-bento-raised"
              >
                <span>{PROFILE.email}</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-bento-muted">
                  {copied ? (
                    <Check className="size-4 text-bento-amber" aria-hidden="true" />
                  ) : (
                    <Copy className="size-4" aria-hidden="true" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </span>
              </button>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm text-bento-muted transition-colors hover:bg-bento-raised hover:text-bento-fg"
              >
                <GithubIcon className="size-4" />
                github.com/aimalrx200
              </a>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
