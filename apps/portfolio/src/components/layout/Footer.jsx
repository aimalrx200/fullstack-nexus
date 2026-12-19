// apps/portfolio/src/components/layout/Footer.jsx

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full py-5 border-t border-surface-border bg-surface-app text-xs text-text-subtle">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs">
        <p className="text-text-subtle">
          © {currentYear} Aimal Khan · Full-Stack Developer (MERN &amp; Next.js)
        </p>

        <div className="flex items-center gap-5">
          <a
            href="https://github.com/aimalrx200"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-subtle hover:text-text-main transition-colors"
          >
            GitHub ↗
          </a>
          <a
            href="https://www.linkedin.com/in/aimalrx"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-subtle hover:text-text-main transition-colors"
          >
            LinkedIn ↗
          </a>
          <a
            href="#top"
            className="text-text-subtle hover:text-brand-primary transition-colors"
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
