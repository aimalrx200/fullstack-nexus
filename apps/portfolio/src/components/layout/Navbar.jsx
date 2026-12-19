"use client";

// apps/portfolio/src/components/layout/Navbar.jsx

import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { LiveGatewayPing } from "../telemetry/LiveGatewayPing";
import { GithubIcon, LinkedinIcon } from "../common/Icons";

const NAV_LINKS = [
  { href: "#projects", label: "Projects" },
  { href: "#topology", label: "Architecture" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

export function Navbar({ onOpenContact, onOpenCommandPalette }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 border-b border-surface-border transition-colors duration-200 ${
        scrolled
          ? "bg-surface-app/90 backdrop-blur-md"
          : "bg-surface-app/75 backdrop-blur-sm"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Identity & Honest Telemetry */}
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-text-main group focus:outline-none min-h-11 shrink-0"
            aria-label="Aimal Khan — Nexus Systems Home"
          >
            <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-surface-card border border-surface-border group-hover:border-text-subtle/60 group-hover:bg-surface-hover transition-colors shrink-0">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 stroke-current fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round"
                aria-hidden="true"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" className="opacity-60" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="font-semibold text-sm tracking-tight text-text-main whitespace-nowrap">
              Aimal Khan
            </span>
          </a>

          <div className="hidden xs:block sm:block shrink-0">
            <LiveGatewayPing compact />
          </div>
        </div>

        {/* Center: Section Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3 py-2 rounded-lg text-xs font-medium text-text-subtle hover:text-text-main hover:bg-surface-hover transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Actions & Real Social Links */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex items-center justify-center gap-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-0 sm:px-3 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-hover text-text-subtle hover:text-text-main transition-colors text-xs cursor-pointer"
            title="Open Command Palette (⌘K)"
            aria-label="Open Command Palette"
          >
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <kbd className="hidden sm:inline font-mono text-xs text-text-subtle">
              ⌘K
            </kbd>
          </button>

          {/* GitHub */}
          <a
            href="https://github.com/aimalrx200"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-hover text-text-subtle hover:text-text-main transition-colors"
            title="GitHub (aimalrx200)"
            aria-label="GitHub Profile"
          >
            <GithubIcon className="w-4 h-4" />
          </a>

          {/* LinkedIn */}
          <a
            href="https://www.linkedin.com/in/aimalrx"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center justify-center min-h-9 min-w-9 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-hover text-text-subtle hover:text-text-main transition-colors"
            title="LinkedIn (aimalrx)"
            aria-label="LinkedIn Profile"
          >
            <LinkedinIcon className="w-4 h-4" />
          </a>

          {/* Contact CTA */}
          <button
            type="button"
            onClick={onOpenContact}
            className="flex items-center justify-center min-h-11 sm:min-h-9 px-3.5 rounded-lg bg-text-main text-surface-app hover:opacity-90 font-medium text-xs tracking-tight transition-opacity cursor-pointer"
          >
            Contact
          </button>
        </div>
      </div>
    </header>
  );
}
