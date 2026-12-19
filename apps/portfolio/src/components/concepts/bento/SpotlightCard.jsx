"use client";

// apps/portfolio/src/components/concepts/bento/SpotlightCard.jsx

import { useRef } from "react";
import { motion } from "framer-motion";

export function SpotlightCard({ as = "div", className = "", index = 0, children, ...props }) {
  const ref = useRef(null);
  const MotionTag = motion[as];

  const handlePointerMove = (event) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  };

  return (
    <MotionTag
      ref={ref}
      onPointerMove={handlePointerMove}
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.07 * index, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`group/spot relative isolate overflow-hidden rounded-3xl border border-bento-fg/10 bg-bento-card shadow-[0_1px_0_0_rgb(255_255_255/0.06)_inset,0_24px_48px_-24px_rgb(0_0_0/0.8)] ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgb(255 181 71 / 0.09), transparent 45%)",
        }}
      />
      {children}
    </MotionTag>
  );
}
