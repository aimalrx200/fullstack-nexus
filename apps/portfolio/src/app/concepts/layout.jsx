// apps/portfolio/src/app/concepts/layout.jsx

import { Geist, Space_Grotesk } from "next/font/google";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata = {
  title: "Homepage Concepts",
  description:
    "Interactive comparison of three homepage redesign directions for Aimal Khan's engineering portfolio.",
  robots: { index: false, follow: false },
};

export default function ConceptsLayout({ children }) {
  return (
    <div className={`${geist.variable} ${spaceGrotesk.variable}`}>
      {children}
    </div>
  );
}
