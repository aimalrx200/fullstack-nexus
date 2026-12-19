"use client";

// apps/portfolio/src/components/concepts/minimal/MinimalConcept.jsx

import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { GithubIcon } from "@/components/common/Icons";
import { PROFILE, PROJECTS, SKILLS } from "../concept-content";
import { useCopy } from "../use-copy";
import { MinimalProjectCard } from "./MinimalProjectCard";

const reveal = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function MinimalConcept() {
  return (
    <div className="min-h-dvh bg-lin-bg font-lin text-lin-fg">
      <MinimalNav />
      <main>
        <MinimalHero />
        <section
          id="lin-work"
          aria-labelledby="lin-work-title"
          className="mx-auto max-w-5xl px-5 py-20 sm:px-8"
        >
          <SectionHeading
            id="lin-work-title"
            eyebrow="Selected work"
            title="Production systems, live today."
          />
          <div className="mt-10 flex flex-col gap-5">
            {PROJECTS.map((project, i) => (
              <MinimalProjectCard key={project.id} project={project} index={i} />
            ))}
          </div>
        </section>
        <MinimalStack />
        <MinimalContact />
      </main>
      <footer className="border-t border-lin-line">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-2 px-5 py-8 text-xs text-lin-muted sm:flex-row sm:px-8">
          <p>{`© ${new Date().getFullYear()} ${PROFILE.name}`}</p>
          <p>Built with Next.js, deployed on Vercel.</p>
        </div>
      </footer>
    </div>
  );
}

function MinimalNav() {
  return (
    <div className="border-b border-lin-line">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-8"
      >
        <a href="#" className="text-sm font-semibold tracking-tight">
          {PROFILE.name}
        </a>
        <ul className="flex items-center gap-6 text-sm text-lin-muted">
          <li className="hidden sm:block">
            <a href="#lin-work" className="transition-colors hover:text-lin-fg">
              Work
            </a>
          </li>
          <li className="hidden sm:block">
            <a href="#lin-stack" className="transition-colors hover:text-lin-fg">
              Stack
            </a>
          </li>
          <li>
            <a
              href="#lin-contact"
              className="rounded-md border border-lin-line bg-lin-raised px-3 py-1.5 text-lin-fg transition-colors hover:border-lin-muted/40"
            >
              Get in touch
            </a>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function MinimalHero() {
  return (
    <section className="relative overflow-hidden border-b border-lin-line">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 h-[480px] bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.08),transparent_65%)]"
      />
      <div className="relative mx-auto flex max-w-5xl flex-col gap-8 px-5 pb-20 pt-24 sm:px-8 sm:pt-32">
        <motion.p
          variants={reveal}
          initial="hidden"
          animate="show"
          className="inline-flex w-fit items-center gap-2 rounded-full border border-lin-line bg-lin-raised px-3 py-1 text-xs text-lin-muted"
        >
          <span className="size-1.5 rounded-full bg-lin-live" aria-hidden="true" />
          {PROFILE.role}
        </motion.p>
        <motion.h1
          variants={reveal}
          initial="hidden"
          animate="show"
          custom={1}
          className="max-w-3xl text-balance text-4xl font-semibold tracking-tighter sm:text-6xl"
        >
          Engineering software that stays fast, secure, and calm under load.
        </motion.h1>
        <motion.p
          variants={reveal}
          initial="hidden"
          animate="show"
          custom={2}
          className="max-w-xl text-pretty text-base leading-relaxed text-lin-muted sm:text-lg"
        >
          {PROFILE.summary}
        </motion.p>
        <motion.div
          variants={reveal}
          initial="hidden"
          animate="show"
          custom={3}
          className="flex flex-wrap items-center gap-3"
        >
          <a
            href="#lin-work"
            className="rounded-md bg-lin-fg px-4 py-2 text-sm font-medium text-lin-bg transition-opacity hover:opacity-90"
          >
            View work
          </a>
          <a
            href={PROFILE.repo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-lin-line px-4 py-2 text-sm text-lin-fg transition-colors hover:bg-lin-raised"
          >
            <GithubIcon className="size-4" />
            Monorepo on GitHub
          </a>
        </motion.div>
      </div>
    </section>
  );
}

function MinimalStack() {
  return (
    <section
      id="lin-stack"
      aria-labelledby="lin-stack-title"
      className="border-y border-lin-line"
    >
      <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8">
        <SectionHeading
          id="lin-stack-title"
          eyebrow="Capabilities"
          title="Depth across the whole stack."
        />
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-lin-line bg-lin-line sm:grid-cols-2">
          {SKILLS.map((category) => (
            <div key={category.name} className="flex flex-col gap-4 bg-lin-bg p-6">
              <div>
                <h3 className="text-sm font-medium">{category.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-lin-muted">
                  {category.description}
                </p>
              </div>
              <ul className="flex flex-col gap-2">
                {category.skills.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-lin-fg/90">{skill.name}</span>
                    <span className="shrink-0 text-xs text-lin-muted">
                      {skill.level}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MinimalContact() {
  const { copied, copy } = useCopy();
  return (
    <section
      id="lin-contact"
      aria-labelledby="lin-contact-title"
      className="mx-auto flex max-w-5xl flex-col items-start gap-6 px-5 py-24 sm:px-8"
    >
      <h2
        id="lin-contact-title"
        className="max-w-2xl text-balance text-3xl font-semibold tracking-tighter sm:text-4xl"
      >
        Building something that needs to scale? Let&apos;s talk.
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={`mailto:${PROFILE.email}?subject=Engineering%20Inquiry`}
          className="inline-flex items-center gap-1.5 rounded-md bg-lin-fg px-4 py-2 text-sm font-medium text-lin-bg transition-opacity hover:opacity-90"
        >
          {PROFILE.email}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => copy(PROFILE.email)}
          className="inline-flex items-center gap-2 rounded-md border border-lin-line px-4 py-2 text-sm text-lin-muted transition-colors hover:bg-lin-raised hover:text-lin-fg"
        >
          {copied ? (
            <Check className="size-4 text-lin-live" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy email"}
        </button>
      </div>
    </section>
  );
}

function SectionHeading({ id, eyebrow, title }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-lin-muted">{eyebrow}</p>
      <h2
        id={id}
        className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        {title}
      </h2>
    </div>
  );
}
