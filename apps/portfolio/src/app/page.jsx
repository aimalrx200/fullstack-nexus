// apps/portfolio/src/app/page.jsx

import { PortfolioShell } from "../components/PortfolioShell";
import { SystemTopology } from "../components/architecture/SystemTopology";
import { TechRadar } from "../components/skills/TechRadar";
import { Footer } from "../components/layout/Footer";

export default function PortfolioPage() {
  return (
    <PortfolioShell
      topologySection={<SystemTopology />}
      skillsSection={<TechRadar />}
      footer={<Footer />}
    />
  );
}
