"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { anomalies, navSections } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { useAudio } from "@/lib/audio";
import { useActiveSection } from "@/lib/hooks";

const IDS = ["top", "story", ...navSections.map((s) => s.id)];

/** Live telemetry readout, shown while SYS_TELEMETRY (Blueprint mode) is on. Every number is measured. */
export function SystemHUD() {
  const { blueprint, caught, plain } = useApp();
  const { beat, ambient, radio } = useAudio();
  const section = useActiveSection(IDS);
  const [stats, setStats] = useState({ fps: 0, frame: 0, scroll: 0, uptime: 0, heap: 0, nodes: 0 });

  useEffect(() => {
    if (!blueprint) return;
    let raf = 0;
    let frames = 0;
    let worst = 0;
    let last = performance.now();
    let windowStart = last;
    const loop = (now: number) => {
      frames++;
      worst = Math.max(worst, now - last);
      last = now;
      if (now - windowStart >= 500) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
        setStats({
          fps: Math.round((frames * 1000) / (now - windowStart)),
          frame: Math.round(worst * 10) / 10,
          scroll: max > 0 ? Math.round((window.scrollY / max) * 100) : 0,
          uptime: Math.round(now / 1000),
          heap: mem ? Math.round(mem.usedJSHeapSize / 1048576) : 0,
          nodes: document.getElementsByTagName("*").length,
        });
        frames = 0;
        worst = 0;
        windowStart = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [blueprint]);

  const rows: Array<[string, string, boolean?]> = [
    ["fps", `${stats.fps}`, stats.fps >= 55],
    ["worst frame", `${stats.frame} ms`],
    ["scroll", `${stats.scroll}%`],
    ["section", section ?? "-"],
    ["dom nodes", `${stats.nodes}`],
    ...(stats.heap ? ([["js heap", `${stats.heap} MB`]] as Array<[string, string]>) : []),
    [
      "audio",
      beat || ambient || radio ? [radio && "radio", beat && "beat", ambient && "ambient"].filter(Boolean).join("+") : "idle",
      beat || ambient || radio,
    ],
    ["packets", `${caught.length}/${anomalies.length}`],
    ["uptime", `${Math.floor(stats.uptime / 60)}:${String(stats.uptime % 60).padStart(2, "0")}`],
  ];

  return (
    <AnimatePresence>
      {blueprint && !plain && (
        <motion.aside
          aria-label="Live system telemetry"
          className="fixed bottom-24 left-4 z-40 hidden w-[200px] rounded-lg border border-signal-cyan/30 bg-canvas/90 p-3 font-mono text-[10.5px] backdrop-blur-md sm:block"
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25 }}
        >
          <p className="mb-2 flex items-center justify-between text-signal-cyan">
            SYS_TELEMETRY
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-signal-cyan" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-signal-cyan" />
            </span>
          </p>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
            {rows.map(([k, v, good]) => (
              <div key={k} className="contents">
                <dt className="text-fg-subtle">{k}</dt>
                <dd className={good ? "metric text-right text-signal-emerald" : "metric text-right text-fg-muted"}>{v}</dd>
              </div>
            ))}
          </dl>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
