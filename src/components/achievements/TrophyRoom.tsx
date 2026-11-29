"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Lock, Trophy, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import {
  ACHIEVEMENTS,
  LEVELS,
  TOTAL_XP,
  achievements,
  levelFor,
  nextUp,
  useAchievements,
  type AchievementDef,
} from "@/lib/achievements";
import { audio } from "@/lib/audio";
import { cn, scrollToSection } from "@/lib/utils";

function Ring({ progress }: { progress: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 72 72" className="h-[72px] w-[72px] -rotate-90" aria-hidden>
      <circle cx="36" cy="36" r={r} fill="none" stroke="rgb(var(--c-line) / 0.1)" strokeWidth="4" />
      <motion.circle
        cx="36"
        cy="36"
        r={r}
        fill="none"
        stroke="rgb(var(--c-cyan))"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - progress) }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function TrophyRoom() {
  const { trophyOpen, setTrophyOpen, setTerminalOpen } = useApp();
  const state = useAchievements();
  const [confirmReset, setConfirmReset] = useState(false);
  const xp = achievements.xp(state);
  const lvl = levelFor(xp);
  const done = Object.keys(state.unlocked).length;
  const next = nextUp(state);

  const go = (a: AchievementDef) => {
    setTrophyOpen(false);
    window.setTimeout(() => {
      if (a.action === "terminal") setTerminalOpen(true);
      else if (a.action === "radio") audio.setRadio(true);
      else if (a.action === "vibe") window.dispatchEvent(new Event("as:open-vibe"));
      else if (a.goto) scrollToSection(a.goto);
    }, 250);
  };

  return (
    <Dialog.Root open={trophyOpen} onOpenChange={setTrophyOpen}>
      <AnimatePresence>
        {trophyOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="fixed inset-x-3 top-[6vh] z-[90] mx-auto flex max-h-[88vh] max-w-[820px] flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] focus:outline-none"
              >
                {/* Header */}
                <div className="flex items-center gap-4 border-b border-line p-4 sm:p-5">
                  <div className="relative grid place-items-center">
                    <Ring progress={lvl.progress} />
                    <span className="metric absolute font-mono text-[15px] font-semibold text-fg">{lvl.index + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="mono-label">clearance level</p>
                    <Dialog.Title className="text-[24px] font-semibold tracking-display text-fg">{lvl.name}</Dialog.Title>
                    <Dialog.Description className="font-mono text-[11px] text-fg-subtle">
                      <span className="metric text-fg-muted">{xp}</span> / {TOTAL_XP} xp ·{" "}
                      <span className="metric text-fg-muted">{done}</span>/{ACHIEVEMENTS.length} unlocked
                      {lvl.next && (
                        <>
                          {" "}
                          · <span className="metric">{lvl.next.min - xp}</span> xp to {lvl.next.name}
                        </>
                      )}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close
                    aria-label="Close achievements"
                    className="grid h-8 w-8 place-items-center self-start rounded-md text-fg-muted hover:bg-fg/[0.06] hover:text-fg"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </Dialog.Close>
                </div>

                {/* Level track */}
                <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-4 py-2.5 sm:px-5">
                  {LEVELS.map((l, i) => (
                    <div key={l.name} className="flex shrink-0 items-center gap-1">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[10px]",
                          i < lvl.index && "text-signal-emerald",
                          i === lvl.index && "bg-signal-cyan/15 text-signal-cyan",
                          i > lvl.index && "text-fg-subtle",
                        )}
                      >
                        {l.name}
                      </span>
                      {i < LEVELS.length - 1 && <span aria-hidden className="h-px w-4 bg-line-strong" />}
                    </div>
                  ))}
                </div>

                <div className="thin-scroll flex-1 overflow-y-auto p-4 sm:p-5">
                  {next && (
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-signal-cyan/30 bg-signal-cyan/[0.06] p-3.5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-signal-cyan">next up · +{next.xp} xp</p>
                        <p className="text-[14px] font-semibold text-fg">{next.title}</p>
                        <p className="text-[12.5px] text-fg-muted">{next.hint}</p>
                      </div>
                      {(next.goto || next.action) && (
                        <button type="button" onClick={() => go(next)} className="btn-primary h-8">
                          take me there
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                        </button>
                      )}
                    </div>
                  )}

                  <ul className="grid gap-2 sm:grid-cols-2">
                    {ACHIEVEMENTS.map((a, i) => {
                      const unlocked = Boolean(state.unlocked[a.id]);
                      const hidden = a.secret && !unlocked;
                      const count = a.counter ? (state.counters[a.counter.key] ?? []).length : 0;
                      return (
                        <motion.li
                          key={a.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i * 0.015, 0.3) }}
                          className={cn(
                            "group flex items-start gap-3 rounded-xl border p-3",
                            unlocked ? "border-signal-cyan/25 bg-signal-cyan/[0.04]" : "border-line bg-fg/[0.015]",
                          )}
                        >
                          <span
                            className={cn(
                              "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                              unlocked ? "bg-signal-cyan/15 text-signal-cyan" : "bg-fg/[0.04] text-fg-subtle",
                            )}
                          >
                            {unlocked ? (
                              <Trophy className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                            ) : (
                              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center justify-between gap-2">
                              <span className={cn("truncate text-[13px] font-medium", unlocked ? "text-fg" : "text-fg-muted")}>
                                {hidden ? "Classified" : a.title}
                              </span>
                              <span className={cn("metric shrink-0 font-mono text-[10px]", unlocked ? "text-signal-emerald" : "text-fg-subtle")}>
                                {a.xp} xp
                              </span>
                            </p>
                            <p className="text-[11.5px] leading-snug text-fg-subtle">{unlocked ? a.desc : hidden ? `secret · ${a.hint}` : a.hint}</p>
                            {a.counter && !unlocked && (
                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="h-1 flex-1 overflow-hidden rounded-full bg-fg/[0.06]">
                                  <div
                                    className="h-full rounded-full bg-signal-cyan/70"
                                    style={{ width: `${(count / a.counter.target) * 100}%` }}
                                  />
                                </div>
                                <span className="metric font-mono text-[10px] text-fg-subtle">
                                  {count}/{a.counter.target}
                                </span>
                              </div>
                            )}
                            {!unlocked && !hidden && (a.goto || a.action) && (
                              <button
                                type="button"
                                onClick={() => go(a)}
                                className="mt-1 font-mono text-[10.5px] text-signal-cyan opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                              >
                                go →
                              </button>
                            )}
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-line px-4 py-2.5 font-mono text-[10.5px] text-fg-subtle sm:px-5">
                  <span>progress lives only in this browser</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmReset) {
                        setConfirmReset(true);
                        window.setTimeout(() => setConfirmReset(false), 3000);
                        return;
                      }
                      achievements.reset();
                      setConfirmReset(false);
                    }}
                    className={cn("hover:text-fg", confirmReset && "text-signal-rose")}
                  >
                    {confirmReset ? "click again to wipe progress" : "reset progress"}
                  </button>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
