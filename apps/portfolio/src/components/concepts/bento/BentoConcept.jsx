"use client";

// apps/portfolio/src/components/concepts/bento/BentoConcept.jsx

import { useCallback, useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { PROFILE, PROJECTS } from "../concept-content";
import { SpotlightCard } from "./SpotlightCard";
import { BentoFeaturedCard } from "./BentoFeaturedCard";
import { BentoProjectCard } from "./BentoProjectCard";
import { BentoTechRadar } from "./BentoTechRadar";
import { ContactDrawer } from "./ContactDrawer";

export function BentoConcept() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const [featured, ...rest] = PROJECTS;

  return (
    <div className="min-h-dvh bg-bento-bg font-body text-bento-fg">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
        <nav
          aria-label="Primary"
          className="mx-auto mb-6 flex w-full items-center justify-between rounded-full border border-bento-fg/10 bg-bento-card/80 py-2 pl-5 pr-2 backdrop-blur"
        >
          <span className="font-display text-sm font-semibold tracking-tight">
            aimal<span className="text-bento-amber">.</span>
          </span>
          <ul className="hidden items-center gap-6 text-sm text-bento-muted sm:flex">
            <li>
              <a href="#bento-work" className="hover:text-bento-fg">
                Work
              </a>
            </li>
            <li>
              <a href="#bento-radar" className="hover:text-bento-fg">
                Tech radar
              </a>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-full bg-bento-amber px-4 py-1.5 text-sm font-medium text-bento-bg transition-transform hover:scale-[1.03]"
          >
            Contact
          </button>
        </nav>

        <main className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <SpotlightCard
            as="section"
            aria-labelledby="bento-hero-title"
            className="flex flex-col justify-between gap-10 p-7 sm:p-9 md:col-span-4"
          >
            <span className="w-fit rounded-full border border-bento-fg/10 bg-bento-raised px-3 py-1 text-xs text-bento-muted">
              {PROFILE.role}
            </span>
            <div className="flex flex-col gap-4">
              <h1
                id="bento-hero-title"
                className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl"
              >
                Hi, I&apos;m Aimal. I build products people{" "}
                <span className="text-bento-amber">actually enjoy</span> using.
              </h1>
              <p className="max-w-lg text-pretty leading-relaxed text-bento-muted">
                {PROFILE.summary}
              </p>
            </div>
          </SpotlightCard>

          <div className="grid grid-cols-2 gap-4 md:col-span-2 md:grid-cols-1">
            <SpotlightCard
              as="button"
              type="button"
              index={1}
              onClick={() => setDrawerOpen(true)}
              className="flex flex-col items-start justify-between gap-6 p-6 text-left"
            >
              <span className="flex size-10 items-center justify-center rounded-2xl bg-bento-amber text-bento-bg">
                <Mail className="size-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-display text-lg font-semibold">
                  Start a conversation
                </span>
                <span className="text-sm text-bento-muted">
                  Open quick actions
                </span>
              </span>
            </SpotlightCard>
            <SpotlightCard
              as="a"
              index={2}
              href={PROFILE.repo}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-start justify-between gap-6 p-6"
            >
              <span className="flex w-full items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-bento-raised">
                  <GithubIcon className="size-5" />
                </span>
                <ArrowUpRight
                  className="size-5 text-bento-muted transition-transform group-hover/spot:-translate-y-0.5 group-hover/spot:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-display text-lg font-semibold">
                  fullstack-nexus
                </span>
                <span className="text-sm text-bento-muted">
                  The monorepo behind it all
                </span>
              </span>
            </SpotlightCard>
          </div>

          <div id="bento-work" className="scroll-mt-20 md:col-span-6">
            <BentoFeaturedCard project={featured} />
          </div>

          {rest.map((project, i) => (
            <BentoProjectCard
              key={project.id}
              project={project}
              index={4 + i}
              className="md:col-span-3"
            />
          ))}

          <div id="bento-radar" className="scroll-mt-20 md:col-span-6">
            <BentoTechRadar />
          </div>
        </main>
      </div>

      <ContactDrawer open={drawerOpen} onClose={closeDrawer} />
    </div>
  );
}
