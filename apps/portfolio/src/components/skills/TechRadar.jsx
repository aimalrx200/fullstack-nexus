// apps/portfolio/src/components/skills/TechRadar.jsx

import { SKILLS_CATEGORIES } from "../../data/skills.data";
import { Code2, Server, ShieldCheck, Database } from "lucide-react";

export function TechRadar() {
  const icons = [Server, ShieldCheck, Code2, Database];
  const categories = Array.isArray(SKILLS_CATEGORIES) ? SKILLS_CATEGORIES : [];

  return (
    <section
      id="skills"
      className="py-16 sm:py-20 border-b border-surface-border bg-surface-app"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="mb-10 sm:mb-12">
          <span className="inline-block font-mono text-xs uppercase tracking-widest text-brand-primary mb-2">
            Technical Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-text-main tracking-tight">
            Tech Radar &amp; Production Stack
          </h2>
          <p className="text-sm text-text-subtle mt-2 max-w-2xl leading-relaxed">
            Core runtimes, cryptographic primitives, frontend frameworks, and
            infrastructure tooling deployed across production services.
          </p>
        </div>

        {/* Skills Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((cat, idx) => {
            const Icon = icons[idx % icons.length] || Code2;

            return (
              <div
                key={cat.name}
                className="rounded-2xl p-6 bg-surface-card border border-surface-border flex flex-col justify-between"
              >
                <div>
                  {/* Category Header */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2.5 rounded-xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-base sm:text-lg text-text-main">
                      {cat.name}
                    </h3>
                  </div>

                  {cat.description && (
                    <p className="text-xs text-text-subtle mb-5 leading-relaxed">
                      {cat.description}
                    </p>
                  )}

                  {/* Skills Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {cat.skills?.map((skill) => (
                      <div
                        key={skill.name}
                        className="px-3.5 py-2.5 rounded-xl bg-surface-app border border-surface-border flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-text-main">
                          {skill.name}
                        </span>
                        {skill.level && (
                          <span className="px-2 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary font-mono text-xs shrink-0">
                            {skill.level}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
