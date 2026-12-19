// apps/portfolio/src/components/concepts/concept-content.js

import { PROJECTS_REGISTRY } from "@/data/projects.data";
import { SKILLS_CATEGORIES } from "@/data/skills.data";

export const CONCEPTS = [
  { id: "minimal", option: 1, label: "Minimalist Linear", short: "Linear" },
  { id: "hud", option: 2, label: "Systems HUD", short: "HUD" },
  { id: "bento", option: 3, label: "Modern Bento", short: "Bento" },
];

export const CONCEPT_IDS = CONCEPTS.map((concept) => concept.id);

export const PROFILE = {
  name: "Aimal Khan",
  role: "Full-Stack & Systems Engineer",
  email: "aimal.engineer@gmail.com",
  github: "https://github.com/aimalrx200",
  repo: "https://github.com/aimalrx200/fullstack-nexus",
  summary:
    "I design and ship production web platforms end to end — from resilient Node.js services and secure data layers to fast, considered React interfaces.",
};

const PREVIEW_IMAGES = {
  "nexus-commerce": "/projects-preview-images/nexus-commerce.webp",
  "key-vault-manager": "/projects-preview-images/key-vault.webp",
  "nexus-ats": "/projects-preview-images/nexus-ats.webp",
};

const SHORT_CODES = {
  "nexus-commerce": "commerce",
  "key-vault-manager": "vault",
  "nexus-ats": "ats",
};

export const PROJECTS = PROJECTS_REGISTRY.map((project) => {
  const [name, subtitle] = project.title.split(" — ");
  return {
    ...project,
    name,
    subtitle,
    code: SHORT_CODES[project.id],
    image: PREVIEW_IMAGES[project.id],
  };
});

export const SKILLS = SKILLS_CATEGORIES;

export const ARCHITECTURES = {
  "nexus-commerce": {
    client: { label: "Storefront UI", tech: "React 19 · Redux Toolkit" },
    api: { label: "Commerce API", tech: "Node.js · Express" },
    services: [
      { label: "Orders & Catalog", tech: "MongoDB Atlas" },
      { label: "Payments", tech: "Stripe" },
      { label: "Live Tracking & Chat", tech: "WebSockets" },
      { label: "Media", tech: "Cloudinary" },
    ],
    log: [
      "resolving storefront → commerce-api",
      "cart.reserve(): soft-lock held during checkout",
      "checkout rails: cards · wallets · cash-on-delivery",
      "fx: USD ($) ↔ PKR (₨) localized formatting",
      "ws: courier + support channels subscribed",
    ],
  },
  "key-vault-manager": {
    client: { label: "Vault Dashboard", tech: "React 19 · ⌘K palette" },
    api: { label: "Secrets API", tech: "Express · Zod gatekeeping" },
    services: [
      { label: "Encrypted Store", tech: "AES-256-GCM" },
      { label: "Audit Ledger", tech: "SHA-256 HMAC" },
      { label: "Sessions", tech: "Token family rotation" },
      { label: "Persistence", tech: "MongoDB Atlas" },
    ],
    log: [
      "mounting vaults: dev · staging · prod",
      "zod: request schema validated, payload sanitized",
      "aead: secret sealed with AES-256-GCM",
      "audit: access event appended to HMAC ledger",
      "session: idle timeout guard armed",
    ],
  },
  "nexus-ats": {
    client: { label: "Recruiter Console", tech: "React Router v7" },
    api: { label: "Hiring API", tech: "Node.js · Express" },
    services: [
      { label: "Pipeline Kanban", tech: "@hello-pangea/dnd" },
      { label: "Public Intake", tech: "Careers portal" },
      { label: "Analytics", tech: "Recharts" },
      { label: "Session Bus", tech: "BroadcastChannel" },
    ],
    log: [
      "careers portal → 'New Applied' column",
      "kanban: optimistic stage move, zero CLS",
      "dossier: 4-tab drawer + 1–5 scorecards",
      "analytics: funnel + velocity aggregated",
      "broadcast: auth state synced across tabs",
    ],
  },
};
