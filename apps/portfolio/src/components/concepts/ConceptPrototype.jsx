"use client";

// apps/portfolio/src/components/concepts/ConceptPrototype.jsx

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CONCEPTS } from "./concept-content";
import { MinimalConcept } from "./minimal/MinimalConcept";
import { HudConcept } from "./hud/HudConcept";
import { BentoConcept } from "./bento/BentoConcept";

const CONCEPT_VIEWS = {
  minimal: MinimalConcept,
  hud: HudConcept,
  bento: BentoConcept,
};

export function ConceptPrototype({ initialConcept }) {
  const [active, setActive] = useState(initialConcept);

  const selectConcept = (id) => {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("c", id);
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target.closest?.("input, textarea, [contenteditable='true']")
      ) {
        return;
      }
      const match = CONCEPTS.find((c) => String(c.option) === event.key);
      if (match) selectConcept(match.id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const ActiveView = CONCEPT_VIEWS[active];

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-50 border-b border-surface-border bg-surface-app/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted transition-colors hover:text-text-main"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Current site
            </Link>
            <span className="h-4 w-px bg-surface-border" aria-hidden="true" />
            <span className="text-xs font-medium text-text-subtle">
              Homepage concepts
            </span>
          </div>

          <nav
            aria-label="Design concepts"
            className="flex flex-1 justify-center lg:flex-none"
          >
            <ul className="flex w-full items-center gap-1 rounded-lg border border-surface-border bg-surface-card p-1 sm:w-auto">
              {CONCEPTS.map((concept) => {
                const isActive = concept.id === active;
                return (
                  <li key={concept.id} className="flex-1 sm:flex-none">
                    <button
                      type="button"
                      onClick={() => selectConcept(concept.id)}
                      aria-pressed={isActive}
                      className={`flex w-full items-center justify-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3.5 ${
                        isActive
                          ? "bg-text-main text-surface-app"
                          : "text-text-subtle hover:bg-surface-hover hover:text-text-main"
                      }`}
                    >
                      <span className="hidden sm:inline">
                        Option {concept.option}:
                      </span>
                      <span className="sm:hidden">
                        {concept.option}. {concept.short}
                      </span>
                      <span className="hidden truncate sm:inline">
                        {concept.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <p className="hidden items-center gap-1.5 text-xs text-text-muted lg:flex">
            Press
            {CONCEPTS.map((c) => (
              <kbd
                key={c.id}
                className="rounded border border-surface-border bg-surface-card px-1.5 py-0.5 text-[11px] text-text-subtle"
              >
                {c.option}
              </kbd>
            ))}
            to switch
          </p>
        </div>
      </header>

      <div key={active}>
        <ActiveView />
      </div>
    </div>
  );
}
