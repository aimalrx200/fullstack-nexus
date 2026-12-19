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
    default: "Aimal Khan — Full-Stack Developer (MERN & Next.js)",
    template: "%s | Aimal Khan",
  },
  description:
    "Full-stack developer with 2+ years of hands-on experience building high-performance MERN and Next.js web applications, real-time WebSocket systems, and scalable REST APIs.",
  keywords: [
    "Full-Stack Developer",
    "MERN Stack",
    "Next.js",
    "React",
    "Node.js",
    "WebSockets",
    "Redis",
    "Aimal Khan",
  ],
  authors: [{ name: "Aimal Khan", url: "https://github.com/aimalrx200" }],
  openGraph: {
    title: "Aimal Khan — Full-Stack Developer (MERN & Next.js)",
    description:
      "Full-stack developer building high-performance MERN & Next.js applications, real-time WebSocket systems, and scalable REST APIs.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aimal Khan — Full-Stack Developer (MERN & Next.js)",
    description:
      "Full-stack developer building high-performance MERN & Next.js applications, real-time WebSocket systems, and scalable REST APIs.",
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
