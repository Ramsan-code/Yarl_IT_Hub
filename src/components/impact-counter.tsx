"use client";

import { useInView, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef } from "react";

export function ImpactCounter({ value, suffix = "", label }: { value: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const motion = useMotionValue(0);
  const spring = useSpring(motion, { damping: 30, stiffness: 90 });

  useEffect(() => {
    if (inView) motion.set(value);
  }, [inView, motion, value]);

  useEffect(() => spring.on("change", (latest) => {
    if (ref.current) ref.current.querySelector("strong")!.textContent = `${Math.round(latest).toLocaleString()}${suffix}`;
  }), [spring, suffix]);

  return (
    <div ref={ref} className="border-l border-white/20 pl-5 md:pl-8">
      <strong className="block text-3xl font-semibold tracking-tight md:text-5xl">0{suffix}</strong>
      <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-white/60 md:text-sm">{label}</span>
    </div>
  );
}
