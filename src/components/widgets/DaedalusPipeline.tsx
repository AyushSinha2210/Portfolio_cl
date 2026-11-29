"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Database, Pause, Play, Radio } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { daedalusPipeline } from "@/data/portfolio";
import { achievements } from "@/lib/achievements";
import { cn } from "@/lib/utils";

const STEP_MS = 1800;

export function DaedalusPipeline() {
  const stages = daedalusPipeline;
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(rootRef, { margin: "-80px" });
  const reduce = useReducedMotion();

  const [autoIndex, setAutoIndex] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);

  const running = playing && pinned === null && hovered === null && inView && !reduce;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setAutoIndex((i) => (i + 1) % stages.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [running, stages.length]);

  const active = hovered ?? pinned ?? autoIndex;
  const stage = stages[active];

  const select = (i: number) => {
    achievements.unlock("pipeline");
    setPinned((current) => (current === i ? null : i));
    setAutoIndex(i);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let delta = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") delta = 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") delta = -1;
    if (delta === 0) return;
    event.preventDefault();
    const next = (i + delta + stages.length) % stages.length;
    buttonRefs.current[next]?.focus();
    achievements.unlock("pipeline");
    setPinned(next);
    setAutoIndex(next);
  };

  const outUri = stage.produces.startsWith("daedalus.") ? `kafka://${stage.produces}` : `pg://${stage.produces}`;

  return (
    <div ref={rootRef} className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="mono-label flex items-center gap-1.5">
          <Radio className="h-3 w-3 text-signal-cyan" strokeWidth={1.75} aria-hidden />
          Agent DAG · live
        </span>
        <button
          type="button"
          onClick={() => {
            setPinned(null);
            setPlaying((p) => !p);
          }}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 font-mono text-[10.5px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          aria-label={running ? "Pause pipeline animation" : "Play pipeline animation"}
        >
          {running ? (
            <Pause className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          ) : (
            <Play className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          )}
          {pinned !== null ? "PINNED" : running ? "AUTO" : "PAUSED"}
        </button>
      </div>

      {/* DAG */}
      <div className="relative">
        <div aria-hidden className="absolute left-[8%] right-[8%] top-[26px] hidden h-px bg-line-strong sm:block" />
        <motion.div
          aria-hidden
          className="absolute left-[8%] top-[26px] hidden h-px bg-signal-cyan sm:block"
          initial={false}
          animate={{ width: `${(active / (stages.length - 1)) * 84}%` }}
          transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
        <div
          role="group"
          aria-label="Pipeline stages. Use arrow keys to move between stages."
          className="relative grid grid-cols-3 gap-2 sm:grid-cols-6"
        >
          {stages.map((s, i) => {
            const isActive = i === active;
            const isDone = i < active;
            return (
              <button
                key={s.id}
                ref={(el) => {
                  buttonRefs.current[i] = el;
                }}
                type="button"
                aria-pressed={pinned === i}
                aria-label={`${s.label} stage. Consumes ${s.consumes}, produces ${s.produces}.`}
                onClick={() => select(i)}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className="group flex flex-col items-center gap-2 rounded-lg py-1"
              >
                <span
                  className={cn(
                    "relative grid h-11 w-11 place-items-center rounded-full border bg-canvas font-mono text-[11px] transition-colors duration-200",
                    isActive
                      ? "border-signal-cyan text-signal-cyan"
                      : isDone
                        ? "border-signal-cyan/40 text-fg-muted"
                        : "border-line-strong text-fg-subtle group-hover:text-fg-muted",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="dag-halo"
                      className="absolute -inset-1 rounded-full border border-signal-cyan/30"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="metric">{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span
                  className={cn(
                    "text-[12px] transition-colors",
                    isActive ? "text-fg" : "text-fg-subtle group-hover:text-fg-muted",
                  )}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage inspector */}
      <div
        className="relative min-h-[196px] overflow-hidden rounded-lg border border-line bg-canvas/60 p-3.5 sm:min-h-[172px]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13.5px] font-medium text-fg">
                {stage.label} agent{" "}
                <span className="font-mono text-[11px] font-normal text-fg-subtle">({stage.agent})</span>
              </p>
              <span className="font-mono text-[10.5px] text-signal-cyan">group.id={stage.agent}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-fg-muted">{stage.responsibility}</p>
            <div className="grid gap-1.5 font-mono text-[11px] sm:grid-cols-2">
              <div className="flex min-w-0 items-center gap-2 rounded-md border border-line px-2 py-1.5">
                <span className="shrink-0 text-fg-subtle">IN</span>
                <span className="truncate text-fg-muted">kafka://{stage.consumes}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2 rounded-md border border-line px-2 py-1.5">
                <span className="shrink-0 text-fg-subtle">OUT</span>
                <span className="truncate text-fg-muted">{outUri}</span>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-fg-subtle">
              <Database className="h-3 w-3 shrink-0 text-signal-emerald" strokeWidth={1.75} aria-hidden />
              <span className="truncate">
                pg.checkpoints ← <span className="text-fg-muted">{stage.checkpoint}</span>
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
