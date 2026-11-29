"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { useEffect, useRef } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { ACHIEVEMENTS, TOTAL_XP, achievements, levelFor, nextUp, useAchievements } from "@/lib/achievements";
import { audio, useAudio } from "@/lib/audio";
import { VIBES, currentVibe, onVibe, setVibe } from "@/lib/vibe";

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
const STANDARD_VIBES = VIBES.filter((v) => !v.secret).map((v) => v.id);

/** Watches for achievement triggers that aren't owned by a single component, and renders unlock toasts. */
export function AchievementLayer() {
  const state = useAchievements();
  const { blueprint, notify, setTrophyOpen, plain } = useApp();
  const { radio } = useAudio();
  const konami = useRef<string[]>([]);

  // Visits, night owl, welcome back.
  useEffect(() => {
    const returning = achievements.recordVisit();
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 5) achievements.unlock("night-owl");
    if (returning) {
      const s = achievements.getSnapshot();
      const lvl = levelFor(achievements.xp(s));
      const done = Object.keys(s.unlocked).length;
      if (done > 0) {
        window.setTimeout(
          () => notify(`Welcome back, ${lvl.name}. ${done}/${ACHIEVEMENTS.length} unlocked. Pick up where you left off.`, "success"),
          2600,
        );
      }
    }
  }, [notify]);

  // First contact: scrolled past the hero.
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.7) {
        achievements.unlock("first-contact");
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (blueprint) achievements.unlock("blueprint");
  }, [blueprint]);

  // Vibes visited (the secret Root vibe doesn't count).
  useEffect(() => {
    const record = (id: string) => {
      if (STANDARD_VIBES.includes(id as (typeof STANDARD_VIBES)[number])) achievements.track("vibes", id);
    };
    record(currentVibe());
    return onVibe(record);
  }, []);

  // Sixty uninterrupted seconds of radio.
  useEffect(() => {
    if (!radio) return;
    const t = window.setTimeout(() => achievements.unlock("on-air"), 60_000);
    return () => window.clearTimeout(t);
  }, [radio]);

  // Konami code: unlocks the Root vibe.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, [contenteditable='true']")) return;
      konami.current = [...konami.current, e.key.toLowerCase()].slice(-KONAMI.length);
      if (konami.current.join(",") === KONAMI.join(",")) {
        konami.current = [];
        achievements.unlock("konami");
        achievements.unlockRootVibe();
        window.setTimeout(() => setVibe("root"), 400);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Toast lifecycle + sound.
  const latest = state.recent[state.recent.length - 1];
  useEffect(() => {
    if (!latest) return;
    audio.sfx("unlock");
    const t = window.setTimeout(() => achievements.dismiss(latest.at), latest.levelUp ? 5200 : 4200);
    return () => window.clearTimeout(t);
  }, [latest]);

  if (plain) return null;

  const xp = achievements.xp(state);
  const next = nextUp(state);

  return (
    <div className="pointer-events-none fixed right-3 top-20 z-[110] flex w-[min(calc(100vw-24px),340px)] flex-col gap-2 sm:right-5">
      <AnimatePresence initial={false}>
        {state.recent.slice(-3).map((r) => {
          const def = ACHIEVEMENTS.find((a) => a.id === r.id);
          if (!def) return null;
          return (
            <motion.div
              key={r.at}
              layout
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-auto relative overflow-hidden rounded-xl border border-signal-cyan/40 bg-surface/95 p-3 shadow-[0_18px_50px_-16px_rgba(0,0,0,0.85)] backdrop-blur-xl"
              role="status"
            >
              {/* shine sweep */}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                initial={{ left: "-40%" }}
                animate={{ left: "140%" }}
                transition={{ duration: 1.1, delay: 0.15, ease: "easeInOut" }}
              />
              <div className="flex items-start gap-3">
                <motion.span
                  initial={{ rotate: -30, scale: 0.4 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 14, delay: 0.1 }}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-signal-cyan/15 text-signal-cyan"
                >
                  <Trophy className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden />
                </motion.span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-signal-cyan">
                    achievement unlocked
                    <span className="metric text-signal-emerald">+{def.xp} xp</span>
                  </p>
                  <p className="mt-0.5 text-[14px] font-semibold text-fg">{def.title}</p>
                  <p className="text-[12px] leading-snug text-fg-muted">{def.desc}</p>
                  {r.levelUp && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="mt-2 flex items-center gap-1.5 rounded-md border border-signal-emerald/40 bg-signal-emerald/10 px-2 py-1 font-mono text-[10.5px] text-signal-emerald"
                    >
                      <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                      clearance granted: {r.levelUp}
                      {r.levelUp === "ROOT" && " · root vibe unlocked"}
                    </motion.p>
                  )}
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-fg/[0.06]">
                  <motion.div
                    className="h-full rounded-full bg-signal-cyan"
                    initial={{ width: `${Math.max(0, ((xp - def.xp) / TOTAL_XP) * 100)}%` }}
                    animate={{ width: `${(xp / TOTAL_XP) * 100}%` }}
                    transition={{ duration: 0.9, delay: 0.3 }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setTrophyOpen(true)}
                  className="flex items-center gap-1 font-mono text-[10px] text-fg-subtle hover:text-fg"
                >
                  {next ? "next" : "all done"}
                  <ArrowRight className="h-3 w-3" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
