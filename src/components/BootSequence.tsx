"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { bootLines, profile } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";

const LINE_MS = 210;
const HOLD_MS = 380;
const SESSION_KEY = "as.booted";

/**
 * Terminal boot overlay shown once per session ("the show").
 * The layout's pre-paint script marks <html data-boot="pending"> so the
 * overlay covers the page from the very first frame. Any key or click skips it.
 */
export function BootSequence() {
  const { bootKey } = useApp();
  const [active, setActive] = useState(false);
  const [lines, setLines] = useState(0);
  const firstRun = useRef(true);

  const finish = () => {
    setActive(false);
    document.documentElement.dataset.boot = "done";
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event("as:boot-done"));
  };

  // Decide whether to play on mount, and replay when bootKey changes.
  useEffect(() => {
    const replay = !firstRun.current;
    firstRun.current = false;
    if (replay || document.documentElement.dataset.boot === "pending") {
      document.documentElement.dataset.boot = "pending";
      setLines(0);
      setActive(true);
    }
  }, [bootKey]);

  useEffect(() => {
    if (!active) return;
    const timers: number[] = [];
    bootLines.forEach((_, i) => timers.push(window.setTimeout(() => setLines(i + 1), 120 + i * LINE_MS)));
    timers.push(window.setTimeout(finish, 120 + bootLines.length * LINE_MS + HOLD_MS));
    const skip = () => finish();
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, [active]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="boot"
          className="boot-overlay fixed inset-0 z-[150] flex flex-col justify-end bg-canvas p-5 sm:p-10"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
          role="status"
          aria-label="Loading"
        >
          <div className="mx-auto w-full max-w-shell font-mono text-[12px] leading-[1.9] text-fg-muted sm:text-[13px]">
            <p className="mb-4 text-fg-subtle">
              {profile.name.toLowerCase().replace(" ", ".")} · portfolio kernel 1.0
            </p>
            {bootLines.slice(0, lines).map((line, i) => (
              <motion.p
                key={line}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18 }}
                className="flex gap-3"
              >
                <span className="metric text-fg-subtle">[{(i * 0.137).toFixed(3).padStart(7, " ")}]</span>
                <span className={i === bootLines.length - 1 ? "text-signal-emerald" : undefined}>{line}</span>
                {i < bootLines.length - 1 && <span className="ml-auto hidden text-signal-cyan sm:inline">OK</span>}
              </motion.p>
            ))}
            <div className="mt-6 h-px w-full overflow-hidden bg-line">
              <motion.div
                className="h-full bg-signal-cyan"
                initial={{ width: "0%" }}
                animate={{ width: `${(lines / bootLines.length) * 100}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
            <div className="mt-3 flex justify-between text-[11px] text-fg-subtle">
              <span className="metric">{Math.round((lines / bootLines.length) * 100)}%</span>
              <button type="button" onClick={finish} className="underline underline-offset-4 hover:text-fg">
                skip the show
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
