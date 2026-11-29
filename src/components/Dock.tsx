"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  ArrowUp,
  AudioLines,
  Command,
  Disc3,
  Palette,
  ScanLine,
  ShieldAlert,
  Square,
  TerminalSquare,
  Trophy,
  Lock,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { anomalies } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { ACHIEVEMENTS, TOTAL_XP, achievements, levelFor, useAchievements } from "@/lib/achievements";
import { RADIO_BPM, audio, useAudio } from "@/lib/audio";
import { cn, scrollToSection } from "@/lib/utils";
import { VIBES, currentVibe, onVibe, setVibe, type VibeId } from "@/lib/vibe";

/* ------------------------------------------------------------------ */
/* Magnifying dock icon                                                */
/* ------------------------------------------------------------------ */

function DockIcon({
  mouseX,
  icon: Icon,
  label,
  active,
  badge,
  badgeTone = "rose",
  spin,
  onClick,
  className,
}: {
  mouseX: MotionValue<number>;
  icon: LucideIcon;
  label: string;
  active?: boolean;
  badge?: string;
  badgeTone?: "rose" | "cyan";
  spin?: boolean;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - r.left - r.width / 2 : Infinity;
  });
  const sizeRaw = useTransform(distance, [-150, 0, 150], [40, 62, 40]);
  const size = useSpring(sizeRaw, { mass: 0.1, stiffness: 180, damping: 13 });
  const iconRaw = useTransform(distance, [-150, 0, 150], [17, 26, 17]);
  const iconSize = useSpring(iconRaw, { mass: 0.1, stiffness: 180, damping: 13 });

  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      style={reduce ? undefined : { width: size, height: size }}
      className={cn(
        "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors",
        active
          ? "border-signal-cyan/50 bg-signal-cyan/15 text-signal-cyan"
          : "border-line bg-fg/[0.04] text-fg-muted hover:text-fg",
        className,
      )}
    >
      <motion.span
        className={cn("grid place-items-center", spin && "animate-[spin_2.4s_linear_infinite]")}
        style={reduce ? undefined : { width: iconSize, height: iconSize }}
      >
        <Icon className="h-full w-full" strokeWidth={1.5} aria-hidden />
      </motion.span>
      {badge && (
        <span
          className={cn(
            "metric absolute -right-1.5 -top-1.5 rounded-full border border-canvas px-1 font-mono text-[9px] leading-[14px] text-canvas",
            badgeTone === "rose" ? "bg-signal-rose" : "bg-signal-cyan",
          )}
        >
          {badge}
        </span>
      )}
      {active && <span aria-hidden className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-signal-cyan" />}
      <AnimatePresence>
        {hover && (
          <motion.span
            initial={{ opacity: 0, y: 4, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 2, x: "-50%" }}
            transition={{ duration: 0.12 }}
            className="pointer-events-none absolute -top-9 left-1/2 whitespace-nowrap rounded-md border border-line-strong bg-surface-raised px-2 py-1 font-mono text-[10.5px] text-fg"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/* Vibe picker                                                         */
/* ------------------------------------------------------------------ */

function readFlag(attr: "grain" | "crtPref") {
  if (typeof document === "undefined") return true;
  return document.documentElement.dataset[attr] !== "off";
}

function VibePanel({ onClose }: { onClose: () => void }) {
  const { rootVibe } = useAchievements();
  const [vibe, setVibeState] = useState<VibeId>(currentVibe());
  const [grain, setGrain] = useState(readFlag("grain"));
  const [crt, setCrt] = useState(readFlag("crtPref"));

  useEffect(() => onVibe(setVibeState), []);

  const toggleGrain = () => {
    const next = !grain;
    setGrain(next);
    document.documentElement.dataset.grain = next ? "on" : "off";
    try {
      localStorage.setItem("as.grain", next ? "on" : "off");
    } catch {
      // ignore
    }
  };
  const toggleCrt = () => {
    const next = !crt;
    setCrt(next);
    const root = document.documentElement;
    root.dataset.crtPref = next ? "on" : "off";
    root.dataset.crt = next && root.dataset.vibe === "phosphor" ? "on" : "off";
    try {
      localStorage.setItem("as.crt", next ? "on" : "off");
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Choose a vibe"
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="absolute bottom-full left-1/2 mb-4 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl border border-line-strong bg-surface/95 p-3 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl"
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <p className="mono-label">vibe</p>
        <button type="button" onClick={onClose} className="font-mono text-[10.5px] text-fg-subtle hover:text-fg">
          esc
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {VIBES.map((v) => {
          const selected = v.id === vibe;
          if (v.secret && !rootVibe) {
            return (
              <div
                key={v.id}
                className="col-span-2 flex items-center gap-3 rounded-xl border border-dashed border-line-strong p-3 text-left"
              >
                <Lock className="h-4 w-4 shrink-0 text-fg-subtle" strokeWidth={1.5} aria-hidden />
                <span>
                  <span className="block text-[13px] font-semibold text-fg-muted">Classified vibe</span>
                  <span className="block font-mono text-[10px] text-fg-subtle">
                    reach ROOT clearance, or remember a very old cheat code
                  </span>
                </span>
              </div>
            );
          }
          return (
            <button
              key={v.id}
              type="button"
              aria-pressed={selected}
              onClick={(e) => setVibe(v.id, { x: e.clientX, y: e.clientY })}
              className={cn(
                "group relative overflow-hidden rounded-xl border p-3 text-left transition-colors",
                selected ? "border-signal-cyan/60" : "border-line hover:border-line-strong",
                v.secret && "col-span-2",
              )}
              style={{ background: v.swatch[0] }}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-70"
                style={{ background: v.swatch[1] }}
              />
              <span className="relative flex gap-1" aria-hidden>
                {v.swatch.slice(1).map((c) => (
                  <span key={c} className="h-2.5 w-6 rounded-full" style={{ background: c, boxShadow: `0 0 12px ${c}` }} />
                ))}
              </span>
              <span className="relative mt-3 block text-[13.5px] font-semibold" style={{ color: v.swatch[1] }}>
                {v.name}
              </span>
              <span className="relative block font-mono text-[10px] text-white/55">{v.tagline}</span>
              {selected && (
                <motion.span
                  layoutId="vibe-selected"
                  className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full"
                  style={{ background: v.swatch[1] }}
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
        <button
          type="button"
          role="switch"
          aria-checked={grain}
          onClick={toggleGrain}
          className={cn("chip", grain && "border-signal-cyan/40 text-signal-cyan")}
        >
          film grain: {grain ? "on" : "off"}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={crt}
          onClick={toggleCrt}
          className={cn("chip", crt && "border-signal-cyan/40 text-signal-cyan")}
          title="Scanlines in the Phosphor vibe"
        >
          crt scanlines: {crt ? "on" : "off"}
        </button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Now playing                                                          */
/* ------------------------------------------------------------------ */

function Vinyl({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn("h-14 w-14 shrink-0", spinning && "animate-[spin_2.6s_linear_infinite]")}
    >
      <circle cx="32" cy="32" r="31" fill="rgb(var(--c-canvas))" stroke="rgb(var(--c-line) / 0.18)" />
      {[27, 24, 21, 18, 15].map((r) => (
        <circle key={r} cx="32" cy="32" r={r} fill="none" stroke="rgb(var(--c-line) / 0.08)" />
      ))}
      <path d="M32 4 A28 28 0 0 1 58 22" fill="none" stroke="rgb(var(--c-line) / 0.25)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="10" fill="rgb(var(--c-cyan))" />
      <circle cx="32" cy="32" r="10" fill="none" stroke="rgb(var(--c-emerald))" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="32" cy="32" r="1.8" fill="rgb(var(--c-canvas))" />
    </svg>
  );
}

function NowPlaying() {
  const { radio, chord, bar } = useAudio();
  return (
    <AnimatePresence>
      {radio && (
        <motion.div
          role="status"
          aria-label={`Now playing lofi radio, chord ${chord}`}
          initial={{ opacity: 0, x: 24, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 24, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="fixed bottom-24 right-4 z-[55] flex w-[min(calc(100vw-32px),300px)] items-center gap-3 rounded-2xl border border-line-strong bg-surface/90 p-3 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        >
          <Vinyl spinning />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-signal-cyan">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-signal-cyan" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-signal-cyan" />
              </span>
              on air · generative
            </p>
            <p className="truncate text-[13.5px] font-semibold text-fg">lofi.ayush.fm</p>
            <p className="whitespace-nowrap font-mono text-[10.5px] text-fg-subtle">
              {RADIO_BPM} bpm · bar <span className="metric">{bar + 1}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <AnimatePresence mode="wait">
              <motion.span
                key={`${chord}-${bar}`}
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="font-mono text-[15px] font-semibold text-fg"
              >
                {chord}
              </motion.span>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => audio.setRadio(false)}
              aria-label="Stop radio"
              className="grid h-6 w-6 place-items-center rounded-md border border-line text-fg-muted hover:text-fg"
            >
              <Square className="h-2.5 w-2.5" strokeWidth={2} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Dock                                                                 */
/* ------------------------------------------------------------------ */

function Divider() {
  return <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 self-center bg-line-strong" />;
}

export function Dock() {
  const { setTerminalOpen, setPaletteOpen, blueprint, toggleBlueprint, caught, plain, setTrophyOpen, trophyOpen } = useApp();
  const ach = useAchievements();
  const { radio, beat, ambient } = useAudio();
  const mouseX = useMotionValue(Infinity);
  const [vibeOpen, setVibeOpen] = useState(false);
  const [gameOn, setGameOn] = useState(false);

  useEffect(() => {
    const onGame = (e: Event) => setGameOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("as:game", onGame);
    return () => window.removeEventListener("as:game", onGame);
  }, []);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const open = () => setVibeOpen(true);
    window.addEventListener("as:open-vibe", open);
    return () => window.removeEventListener("as:open-vibe", open);
  }, []);

  useEffect(() => {
    if (!vibeOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setVibeOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setVibeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [vibeOpen]);

  if (plain) return null;

  const left = anomalies.length - caught.length;
  const xp = achievements.xp(ach);
  const lvl = levelFor(xp);
  const unlockedCount = Object.keys(ach.unlocked).length;
  const items: Array<ReactNode> = [
    <DockIcon key="term" mouseX={mouseX} icon={TerminalSquare} label="terminal  `" onClick={() => setTerminalOpen(true)} />,
    <DockIcon
      key="cmd"
      mouseX={mouseX}
      icon={Command}
      label="command menu"
      onClick={() => setPaletteOpen(true)}
      className="hidden sm:grid"
    />,
    <Divider key="d1" />,
    <DockIcon
      key="vibe"
      mouseX={mouseX}
      icon={Palette}
      label="vibe"
      active={vibeOpen}
      onClick={() => setVibeOpen((o) => !o)}
    />,
    <DockIcon
      key="radio"
      mouseX={mouseX}
      icon={Disc3}
      label={radio ? "stop lofi radio" : "lofi radio"}
      active={radio}
      spin={radio}
      onClick={() => audio.setRadio(!radio)}
    />,
    <DockIcon
      key="beat"
      mouseX={mouseX}
      icon={AudioLines}
      label={beat ? "stop 128 bpm beat" : "128 bpm beat"}
      active={beat}
      onClick={() => audio.setBeat(!beat)}
    />,
    <DockIcon
      key="ambient"
      mouseX={mouseX}
      icon={Waves}
      label={ambient ? "stop ambient" : "ambient drone"}
      active={ambient}
      onClick={() => audio.setAmbient(!ambient)}
      className="hidden sm:grid"
    />,
    <Divider key="d2" />,
    <DockIcon
      key="trophy"
      mouseX={mouseX}
      icon={Trophy}
      label={`clearance ${lvl.name} · ${unlockedCount}/${ACHIEVEMENTS.length}`}
      active={trophyOpen}
      badge={`${Math.round((xp / TOTAL_XP) * 100)}%`}
      badgeTone="cyan"
      onClick={() => setTrophyOpen(true)}
    />,
    <DockIcon
      key="sys"
      mouseX={mouseX}
      icon={ScanLine}
      label="sys_telemetry"
      active={blueprint}
      onClick={toggleBlueprint}
      className="hidden sm:grid"
    />,
    <DockIcon
      key="hunt"
      mouseX={mouseX}
      icon={ShieldAlert}
      label={left ? `${left} rogue packet${left > 1 ? "s" : ""} loose` : "network clean"}
      badge={left ? String(left) : undefined}
      onClick={() => {
        const next = anomalies.find((a) => !caught.includes(a.id));
        scrollToSection(next ? next.section : "contact");
      }}
    />,
    <DockIcon
      key="top"
      mouseX={mouseX}
      icon={ArrowUp}
      label="back to top"
      onClick={() => scrollToSection("top")}
      className="hidden sm:grid"
    />,
  ];

  return (
    <>
      <NowPlaying />
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[55] flex justify-center px-3 sm:bottom-4">
        <div ref={wrapRef} className="pointer-events-auto relative">
          <AnimatePresence>{vibeOpen && <VibePanel onClose={() => setVibeOpen(false)} />}</AnimatePresence>
          <motion.nav
            aria-label="Dock"
            onMouseMove={(e) => mouseX.set(e.clientX)}
            onMouseLeave={() => mouseX.set(Infinity)}
            initial={{ y: 80, opacity: 0 }}
            animate={gameOn ? { y: 110, opacity: 0 } : { y: 0, opacity: 1 }}
            aria-hidden={gameOn || undefined}
            transition={{ type: "spring", stiffness: 260, damping: 26, delay: 0.4 }}
            className="flex h-[58px] items-end gap-1.5 rounded-2xl border border-line-strong bg-surface/70 px-2 pb-[8px] shadow-[0_16px_40px_-14px_rgba(0,0,0,0.85)] backdrop-blur-xl backdrop-saturate-150"
          >
            {items}
          </motion.nav>
        </div>
      </div>
    </>
  );
}
