"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  type MotionStyle,
} from "framer-motion";
import { type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* Word-by-word blur-in title                                          */
/* ------------------------------------------------------------------ */

export function WordReveal({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <motion.span
            key={`${word}-${i}`}
            className="inline-block whitespace-pre"
            initial={{ opacity: 0, y: "0.45em", filter: "blur(8px)" }}
            whileInView={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: delay + i * 0.06, ease }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        ))}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Rubber stamp that slams on when scrolled into view                  */
/* ------------------------------------------------------------------ */

export function Stamp({ label, className }: { label: string; className?: string }) {
  return (
    <motion.span
      aria-hidden
      className={cn(
        "pointer-events-none inline-flex select-none items-center rounded-[3px] border-[2.5px] border-stamp/80 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-stamp/90 [mask-image:radial-gradient(circle_at_30%_40%,#000_55%,rgba(0,0,0,0.55)_100%)]",
        className,
      )}
      initial={{ opacity: 0, scale: 2.4, rotate: -18 }}
      whileInView={{ opacity: 1, scale: 1, rotate: -7 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", stiffness: 520, damping: 22, mass: 0.9, delay: 0.25 }}
      style={{ mixBlendMode: "screen" }}
    >
      {label}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Handwritten margin note with a self-drawing arrow                   */
/* ------------------------------------------------------------------ */

export function MarginNote({
  children,
  direction = "down-right",
  className,
  delay = 0,
}: {
  children: ReactNode;
  direction?: "down-right" | "down-left" | "right";
  className?: string;
  delay?: number;
}) {
  const paths = {
    "down-right": "M4 6 C 26 6, 40 14, 44 34 M36 27 L44 34 L48 25",
    "down-left": "M48 6 C 26 6, 12 14, 8 34 M4 25 L8 34 L16 27",
    right: "M2 20 C 18 6, 34 6, 50 16 M42 9 L50 16 L41 21",
  } as const;
  return (
    <motion.div
      aria-hidden
      className={cn("pointer-events-none flex items-start gap-1 font-hand text-[22px] leading-[1.05] text-signal-cyan/90", className)}
      initial={{ opacity: 0, y: 6 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease }}
    >
      <span className="max-w-[170px] -rotate-2">{children}</span>
      <svg viewBox="0 0 52 40" className="h-9 w-11 shrink-0 text-signal-emerald" fill="none">
        <motion.path
          d={paths[direction]}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.9, delay: delay + 0.25, ease: "easeInOut" }}
        />
      </svg>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Pointer tilt                                                        */
/* ------------------------------------------------------------------ */

export function Tilt({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 260, damping: 22 });
  const sry = useSpring(ry, { stiffness: 260, damping: 22 });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    rx.set(-py * max);
    ry.set(px * max);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const style: MotionStyle = { rotateX: srx, rotateY: sry, transformPerspective: 900 };
  return (
    <motion.div className={className} style={style} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Magnetic hover                                                      */
/* ------------------------------------------------------------------ */

export function Magnetic({ children, strength = 0.3 }: { children: ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 300, damping: 20 });
  const y = useSpring(0, { stiffness: 300, damping: 20 });
  return (
    <motion.span
      className="inline-flex"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll-linked entrance: card rises out of the floor with a 3D tilt  */
/* ------------------------------------------------------------------ */

export function ScrollRise({ children, className }: { children: ReactNode; className?: string }) {
  // Always the same element on server and client. Branching on
  // useReducedMotion() here caused a hydration attribute mismatch that left the
  // SSR `opacity:0` stuck for reduced-motion users. MotionConfig
  // reducedMotion="user" already drops the transforms for them.
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 56, rotateX: 12, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, ease }}
      style={{ transformPerspective: 1400, transformOrigin: "50% 100%" }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Top scroll progress hairline                                        */
/* ------------------------------------------------------------------ */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-signal-cyan"
      style={{ scaleX }}
    />
  );
}
