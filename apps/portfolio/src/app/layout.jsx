// apps/portfolio/src/app/layout.jsx

import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Aimal Khan — Full-Stack Systems & Distributed Architect",
    template: "%s | Aimal Khan",
  },
  description:
    "Systems & Full-Stack Engineer Portfolio and Monorepo Project Showcase — distributed systems, full-stack web architectures, and production engineering.",
  keywords: [
    "Full-Stack Engineer",
    "Distributed Systems",
    "Next.js",
    "React",
    "Node.js",
    "Aimal Khan",
    "Nexus Systems",
  ],
  authors: [{ name: "Aimal Khan", url: "https://github.com/aimalrx200" }],
  openGraph: {
    title: "Aimal Khan — Full-Stack Systems & Distributed Architect",
    description:
      "Systems & Full-Stack Engineer Portfolio and Monorepo Project Showcase.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aimal Khan — Full-Stack Systems & Distributed Architect",
    description:
      "Systems & Full-Stack Engineer Portfolio and Monorepo Project Showcase.",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
  colorScheme: "only dark",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-surface-app text-text-main antialiased selection:bg-brand-primary selection:text-black">
        {children}
      </body>
    </html>
  );
}
