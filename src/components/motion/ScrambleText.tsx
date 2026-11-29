"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEF";

/** Fires once the boot overlay has finished (or immediately if there was none). */
export function onBootDone(fn: () => void): () => void {
  if (typeof document === "undefined") return () => undefined;
  if (document.documentElement.dataset.boot !== "pending") {
    fn();
    return () => undefined;
  }
  const handler = () => fn();
  window.addEventListener("as:boot-done", handler, { once: true });
  return () => window.removeEventListener("as:boot-done", handler);
}

/**
 * Decrypt-style text reveal: characters cycle through random glyphs and lock
 * in left to right. Server-renders the final text; screen readers always get it.
 */
export function ScrambleText({
  text,
  delay = 0,
  duration = 900,
  className,
}: {
  text: string;
  delay?: number;
  duration?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduce) {
      setDisplay(text);
      return;
    }
    let raf = 0;
    let timeout = 0;
    const run = () => {
      const start = performance.now();
      const tick = () => {
        const progress = Math.min(1, (performance.now() - start) / duration);
        const locked = Math.floor(progress * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (i < locked || ch === " ") out += ch;
          else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        setDisplay(out);
        if (progress < 1) raf = requestAnimationFrame(tick);
      };
      tick();
    };
    const cancelBoot = onBootDone(() => {
      timeout = window.setTimeout(run, delay);
    });
    return () => {
      cancelBoot();
      window.clearTimeout(timeout);
      cancelAnimationFrame(raf);
    };
  }, [text, delay, duration, reduce]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{display}</span>
    </span>
  );
}
