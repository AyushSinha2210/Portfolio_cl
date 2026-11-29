"use client";

import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Check, Command, Copy, FileDown, MapPin } from "lucide-react";
import { useState } from "react";
import { profile, telemetry, type TelemetryCard } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { Magnetic, Stamp } from "@/components/motion/Effects";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { useCountUp, useIsMac } from "@/lib/hooks";
import { cn, formatNumber, scrollToSection } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* Telemetry visuals (pure SVG, no decoration beyond the data)         */
/* ------------------------------------------------------------------ */

function GaugeVisual({ ratio }: { ratio: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90" aria-hidden>
      <circle cx="22" cy="22" r={r} fill="none" stroke="rgb(var(--c-line) / 0.1)" strokeWidth="3" />
      <motion.circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke="var(--signal-emerald)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        whileInView={{ strokeDashoffset: c * (1 - ratio) }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease }}
      />
    </svg>
  );
}

function BarsVisual() {
  // Decorative activity histogram.
  const bars = [0.35, 0.6, 0.45, 0.85, 0.55, 0.95, 0.7, 0.5, 0.8, 0.65];
  return (
    <div className="flex h-10 items-end gap-[3px]" aria-hidden>
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className={cn("w-[5px] rounded-[1.5px]", i === 5 ? "bg-signal-cyan" : "bg-fg/15")}
          initial={{ height: 2 }}
          whileInView={{ height: `${h * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: i * 0.04, ease }}
        />
      ))}
    </div>
  );
}

function DagVisual() {
  const xs = [4, 20, 36, 52, 68, 84];
  return (
    <svg viewBox="0 0 88 20" className="h-5 w-[88px]" aria-hidden>
      <line
        x1="4"
        y1="10"
        x2="84"
        y2="10"
        stroke="var(--signal-cyan)"
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeDasharray="3 5"
        className="animate-dash-flow"
      />
      {xs.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="10"
          r="3"
          fill={i === 5 ? "var(--signal-cyan)" : "var(--canvas)"}
          stroke="var(--signal-cyan)"
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}

function StreamVisual() {
  return (
    <svg viewBox="0 0 88 24" className="h-6 w-[88px]" aria-hidden>
      {[4, 12, 20].map((y, i) => (
        <line
          key={y}
          x1="0"
          y1={y}
          x2="88"
          y2={y}
          stroke="var(--signal-emerald)"
          strokeOpacity={0.25 + i * 0.25}
          strokeWidth="1"
          strokeDasharray={i === 2 ? "6 4" : "2 6"}
          className="animate-dash-flow"
        />
      ))}
    </svg>
  );
}

function TelemetryTile({ card, delay, index }: { card: TelemetryCard; delay: number; index: number }) {
  const { ref, value } = useCountUp<HTMLSpanElement>(card.value);

  const visual = {
    gauge: <GaugeVisual ratio={card.value / 10} />,
    bars: <BarsVisual />,
    dag: <DagVisual />,
    stream: <StreamVisual />,
  }[card.visual];

  return (
    <div className="h-full animate-enter" style={{ animationDelay: `${Math.round(delay * 1000)}ms` }}>
      <SpotlightCard
        className="h-full"
        innerClassName="flex flex-col justify-between gap-5 p-4 sm:p-5"
        blueprint={{ label: `<Telemetry id="${card.id}" />` }}
      >
        <span className="fig block truncate">
          fig. 0{index + 1}
          <span className="mx-1.5 text-fg-subtle/60">·</span>
          <span className="text-fg-muted">{card.label.toLowerCase()}</span>
        </span>
        <div>
          <div className="flex items-end justify-between gap-3">
          <p className="flex min-w-0 items-baseline gap-1.5">
            <span ref={ref} className="display metric text-[42px] leading-[0.9] text-fg sm:text-[50px]">
              {card.prefix}
              {formatNumber(value, card.decimals)}
              {card.suffix}
            </span>
            {card.unit && <span className="font-mono text-[11.5px] text-fg-subtle">{card.unit}</span>}
          </p>
          <span className="hidden shrink-0 pb-1 xl:block">{visual}</span>
          </div>
          <p className="mt-2.5 flex items-center gap-2 text-[12.5px] leading-snug text-fg-muted">
            <span
              aria-hidden
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                card.signal === "cyan" ? "bg-signal-cyan" : "bg-signal-emerald",
              )}
            />
            {card.caption}
          </p>
        </div>
      </SpotlightCard>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hand-drawn underline                                                */
/* ------------------------------------------------------------------ */

function Scribble({ children, delay = 0.6 }: { children: string; delay?: number }) {
  return (
    <span className="scribble">
      {children}
      <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden>
        <motion.path
          d="M2 9 C 40 3, 80 12, 120 6 S 180 4, 198 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, delay, ease: "easeInOut" }}
        />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function HeroBento() {
  const { setPaletteOpen, setTerminalOpen, copy } = useApp();
  const isMac = useIsMac();
  const [copied, setCopied] = useState(false);
  const [first, ...rest] = profile.name.split(" ");
  const last = rest.join(" ");
  const [e0, e1, e2] = profile.headline.emphasis;
  const github = profile.socials.find((s) => s.id === "github");

  const onCopy = async () => {
    await copy(profile.email, "Email");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="top" aria-labelledby="hero-title" className="relative min-h-[100svh] pb-20 pt-28 sm:pb-24 sm:pt-32">
      <div aria-hidden className="hero-vignette" />
      <div className="shell relative">
        {/* Masthead meta */}
        <div
          style={{ animationDelay: "0ms" }}
          className="animate-enter flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line-strong pb-3"
        >
          <span className="fig">
            fig. 00 <span className="mx-1 text-fg-subtle/60">·</span> the desk, after hours
          </span>
          <span className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 font-mono text-[11px] text-fg-subtle sm:inline-flex">
              <MapPin className="h-3 w-3" strokeWidth={1.5} aria-hidden />
              {profile.location}
            </span>
            <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[11px] text-fg-muted">
              <span aria-hidden className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-signal-emerald" />
                <span className="relative h-2 w-2 rounded-full bg-signal-emerald" />
              </span>
              <span className="truncate">{profile.availability}</span>
            </span>
          </span>
        </div>

        {/* Name */}
        <div className="relative mt-8 sm:mt-10">
          <span aria-hidden className="bp-only bp-tag -top-6 left-0">
            {"<Masthead /> · display serif · riso plate"}
          </span>
          <motion.p
            aria-hidden
            initial={{ opacity: 0, rotate: -10, y: 8 }}
            animate={{ opacity: 1, rotate: -6, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease }}
            className="pointer-events-none absolute -top-1 left-[46%] hidden font-hand text-[28px] leading-none text-signal-cyan md:block lg:left-[40%]"
          >
            hi, that&apos;s me ↘
          </motion.p>
          <h1
            id="hero-title"
            style={{ animationDelay: "60ms" }}
            className="animate-enter display text-[clamp(64px,14vw,196px)] leading-[0.84] text-fg"
          >
            <span className="sr-only">
              {profile.name}, {profile.role}
            </span>
            <span aria-hidden className="block">
              {first}
            </span>
            <span aria-hidden className="flex flex-wrap items-end gap-x-6">
              <span className="riso-text italic" data-text={last}>
                {last}
              </span>
              <Stamp label="InfoSec · VIT" className="mb-[0.4em] hidden text-[10px] sm:inline-flex" />
            </span>
          </h1>
        </div>

        {/* Statement + spec sheet */}
        <div className="mt-12 grid items-start gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
          <div className="relative min-w-0">
            <p
              style={{ animationDelay: "140ms" }}
              className="animate-enter display max-w-xl text-[30px] leading-[1.1] text-fg sm:text-[38px]"
            >
              {profile.headline.lead} <Scribble>{e0}</Scribble>, <em className="text-signal-cyan">{e1}</em> &amp;{" "}
              <em className="text-signal-emerald">{e2}</em> that hold up under load.
            </p>

            <p
              style={{ animationDelay: "200ms" }}
              className="animate-enter mt-6 max-w-lg text-[15.5px] leading-relaxed text-fg-muted"
            >
              {profile.summary}
            </p>

            <div style={{ animationDelay: "260ms" }} className="animate-enter mt-8 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button type="button" className="btn-primary" onClick={() => scrollToSection("work")}>
                  See the work
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                </button>
              </Magnetic>
              {github && (
                <a href={github.url} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  <GitHubIcon size={14} />
                  GitHub
                  <ArrowUpRight className="h-3 w-3 text-fg-subtle" strokeWidth={1.75} aria-hidden />
                </a>
              )}
              {profile.resumeUrl && (
                <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  <FileDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                  Résumé
                </a>
              )}
            </div>

            <div
              style={{ animationDelay: "320ms" }}
              className="animate-enter mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[12px] text-fg-subtle"
            >
              <button
                type="button"
                onClick={onCopy}
                className="group inline-flex items-center gap-2 transition-colors hover:text-fg"
                aria-label={`Copy email address ${profile.email}`}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-signal-emerald" strokeWidth={1.75} aria-hidden />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                )}
                <span className="link-ink">{profile.email}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
              >
                <span className="kbd">{isMac ? <Command className="h-2.5 w-2.5" strokeWidth={2} /> : "Ctrl"}</span>
                <span className="kbd">K</span>
                menu
              </button>
              <button
                type="button"
                onClick={() => setTerminalOpen(true)}
                className="hidden items-center gap-1.5 transition-colors hover:text-fg sm:inline-flex"
              >
                <span className="kbd">`</span>
                shell
              </button>
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="mb-3 flex items-center gap-4">
              <span className="fig shrink-0">spec sheet · verified numbers</span>
              <span aria-hidden className="h-px flex-1 bg-line-strong" />
            </div>
            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
              {telemetry.map((card, i) => (
                <TelemetryTile key={card.id} card={card} index={i} delay={0.2 + i * 0.07} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
