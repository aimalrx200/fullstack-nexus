"use client";

// apps/portfolio/src/components/command-palette/CommandPalette.jsx

import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, ArrowRight } from "lucide-react";

export function CommandPalette({ isOpen, onClose, onOpenContact }) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  const actions = useMemo(
    () => [
      {
        id: "scroll-projects",
        title: "Jump to Production Systems",
        desc: "View Nexus Commerce, Key Vault Manager, and Nexus ATS",
        category: "Section",
        action: () => {
          onClose();
          document
            .getElementById("projects")
            ?.scrollIntoView({ behavior: "smooth" });
        },
      },
      {
        id: "scroll-topology",
        title: "Jump to System Architecture & Telemetry",
        desc: "Review architectural standards and live API health",
        category: "Section",
        action: () => {
          onClose();
          document
            .getElementById("topology")
            ?.scrollIntoView({ behavior: "smooth" });
        },
      },
      {
        id: "scroll-skills",
        title: "Jump to Tech Radar & Stack",
        desc: "Inspect backend, security, frontend, and DevOps expertise",
        category: "Section",
        action: () => {
          onClose();
          document
            .getElementById("skills")
            ?.scrollIntoView({ behavior: "smooth" });
        },
      },
      {
        id: "open-contact",
        title: "Open Direct Contact",
        desc: "Copy email or connect via GitHub and LinkedIn",
        category: "Action",
        action: () => {
          onClose();
          onOpenContact?.();
        },
      },
      {
        id: "commerce-demo",
        title: "Launch Nexus Commerce",
        desc: "Multi-currency e-commerce engine with live order tracking",
        category: "Live App",
        action: () => {
          onClose();
          window.open("https://nexus-commerce-frontend.vercel.app", "_blank");
        },
      },
      {
        id: "vault-demo",
        title: "Launch Key Vault Manager",
        desc: "Zero-trust secrets dashboard with 1-click evaluator login",
        category: "Live App",
        action: () => {
          onClose();
          window.open("https://fullstack-nexus-frontend.vercel.app", "_blank");
        },
      },
      {
        id: "ats-demo",
        title: "Launch Nexus ATS",
        desc: "Talent acquisition suite with Kanban pipeline & analytics",
        category: "Live App",
        action: () => {
          onClose();
          window.open("https://nexus-ats-frontend.vercel.app", "_blank");
        },
      },
      {
        id: "github-monorepo",
        title: "View GitHub Monorepo (fullstack-nexus)",
        desc: "Explore npm workspaces, CI/CD pipeline, and source code",
        category: "Source",
        action: () => {
          onClose();
          window.open("https://github.com/aimalrx200/fullstack-nexus", "_blank");
        },
      },
      {
        id: "linkedin-profile",
        title: "Open LinkedIn Profile",
        desc: "Connect with Aimal Khan on LinkedIn",
        category: "Social",
        action: () => {
          onClose();
          window.open("https://www.linkedin.com/in/aimalrx", "_blank");
        },
      },
    ],
    [onClose, onOpenContact],
  );

  const filtered = useMemo(
    () =>
      actions.filter(
        (a) =>
          a.title.toLowerCase().includes(query.toLowerCase()) ||
          a.desc.toLowerCase().includes(query.toLowerCase()) ||
          a.category.toLowerCase().includes(query.toLowerCase()),
      ),
    [actions, query],
  );

  const handleClose = () => {
    setQuery("");
    setSelectedIndex(0);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();

    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setQuery("");
        setSelectedIndex(0);
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0
            ? (prev - 1 + filtered.length) % filtered.length
            : 0,
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        setQuery("");
        setSelectedIndex(0);
        filtered[selectedIndex].action();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = origOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, filtered, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="relative w-full max-w-xl bg-surface-card border border-surface-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-border bg-surface-app">
          <Search className="w-4 h-4 text-brand-primary shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command, project, or section..."
            className="w-full bg-transparent text-sm text-text-main placeholder:text-text-subtle focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg text-text-subtle hover:text-text-main hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Close Command Palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="p-2 space-y-1 max-h-80 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-xs text-text-subtle font-mono">
              No commands matching &quot;{query}&quot;
            </p>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-left px-3 py-2.5 min-h-11 rounded-lg transition-colors flex items-center justify-between gap-3 group cursor-pointer ${
                    isSelected
                      ? "bg-surface-hover border border-surface-border"
                      : "border border-transparent hover:bg-surface-hover"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-medium text-xs transition-colors ${
                          isSelected
                            ? "text-brand-primary"
                            : "text-text-main group-hover:text-brand-primary"
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-surface-app border border-surface-border text-text-subtle">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-text-subtle mt-0.5 truncate">
                      {item.desc}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isSelected
                        ? "text-brand-primary"
                        : "text-text-subtle group-hover:text-brand-primary"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 border-t border-surface-border bg-surface-app flex items-center justify-between text-xs font-mono text-text-subtle">
          <span>↑↓ to navigate · ↵ to select</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
