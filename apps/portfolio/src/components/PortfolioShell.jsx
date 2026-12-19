"use client";

// apps/portfolio/src/components/PortfolioShell.jsx

import { useState, useEffect, useCallback } from "react";
import { Navbar } from "./layout/Navbar";
import { HeroSection } from "./hero/HeroSection";
import { ProjectRegistryGrid } from "./projects/ProjectRegistryGrid";
import { ContactSection } from "./contact/ContactSection";
import { VaultDeepDiveModal } from "./projects/VaultDeepDiveModal";
import { ContactModal } from "./contact/ContactModal";
import { CommandPalette } from "./command-palette/CommandPalette";

export function PortfolioShell({ topologySection, skillsSection, footer }) {
  const [activeProject, setActiveProject] = useState(null);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);

  const openContact = useCallback(() => setIsContactOpen(true), []);
  const closeContact = useCallback(() => setIsContactOpen(false), []);
  const openCommand = useCallback(() => setIsCommandOpen(true), []);
  const closeCommand = useCallback(() => setIsCommandOpen(false), []);

  // Global ⌘K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-dvh w-full bg-surface-app text-text-main flex flex-col font-sans-main overflow-x-hidden antialiased">
      <Navbar
        onOpenContact={openContact}
        onOpenCommandPalette={openCommand}
      />

      <main className="flex-1 w-full">
        <HeroSection onOpenCommandPalette={openCommand} />
        <ProjectRegistryGrid onOpenDeepDive={setActiveProject} />
        {topologySection}
        {skillsSection}
        <ContactSection onOpenContactModal={openContact} />
      </main>

      {footer}

      <VaultDeepDiveModal
        isOpen={Boolean(activeProject)}
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />

      <ContactModal isOpen={isContactOpen} onClose={closeContact} />

      <CommandPalette
        isOpen={isCommandOpen}
        onClose={closeCommand}
        onOpenContact={openContact}
      />
    </div>
  );
}
