"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { animate, createTimeline, stagger } from "animejs";

export function GlobalRouteTransitionBar() {
  const pathname = usePathname() || "/";
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sweep = sweepRef.current;
    const aura = auraRef.current;
    if (!sweep) return;

    const tl = createTimeline({
      defaults: { ease: "outExpo" },
    });

    tl.add(sweep, {
      scaleX: [0, 1],
      opacity: [0.95, 0],
      duration: 620,
    });

    if (aura) {
      tl.add(
        aura,
        {
          opacity: [0.22, 0],
          duration: 540,
        },
        0,
      );
    }

    return () => {
      tl.revert();
    };
  }, [pathname]);

  return (
    <>
      <div
        ref={sweepRef}
        aria-hidden="true"
        style={{ transformOrigin: "0% 50%", opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 right-0 z-[95] h-[2px] bg-gradient-to-r from-[#64748B] via-[#F5F7FA] to-[#B8C2CC] shadow-[0_0_16px_rgba(245,247,250,0.85)]"
      />
      <div
        ref={auraRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 z-[45] bg-[radial-gradient(ellipse_at_top,rgba(184,194,204,0.16),transparent_60%)]"
      />
    </>
  );
}

export function SmoothRouteShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0.35 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 min-h-screen"
    >
      {children}
    </motion.div>
  );
}

export function PageElementTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname() || "/";
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const targets = el.querySelectorAll(".saul-card, .rounded-2xl, .rounded-xl");
    if (targets.length === 0) return;

    const anim = animate(targets, {
      translateY: [12, 0],
      opacity: [0.55, 1],
      duration: 500,
      delay: stagger(36, { start: 30 }),
      ease: "outExpo",
    });

    return () => {
      anim.revert();
    };
  }, [pathname]);

  return (
    <motion.div
      key={pathname}
      ref={containerRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
