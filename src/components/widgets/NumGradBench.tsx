"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Gauge, RotateCcw, ShieldCheck, Sigma } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { achievements } from "@/lib/achievements";
import { numgradExperiments, type LayoutExperiment } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Finite-difference lab: computed live in the browser                 */
/* f(x) = sin(x) · x²   at   x₀ = 1.3                                  */
/* ------------------------------------------------------------------ */

const X0 = 1.3;
const f = (x: number) => Math.sin(x) * x * x;
const fPrime = (x: number) => Math.cos(x) * x * x + 2 * x * Math.sin(x);

function sci(value: number): string {
  if (value === 0) return "0";
  const [mantissa, exponent] = value.toExponential(2).split("e");
  return `${mantissa}e${Number(exponent)}`;
}

function useFiniteDifference(exp: number) {
  return useMemo(() => {
    const h = 10 ** -exp;
    const exact = fPrime(X0);
    const forward = (f(X0 + h) - f(X0)) / h;
    const central = (f(X0 + h) - f(X0 - h)) / (2 * h);
    return {
      h,
      forwardErr: Math.abs(forward - exact),
      centralErr: Math.abs(central - exact),
    };
  }, [exp]);
}

/** Maps an absolute error onto a 0–1 bar on a log scale (1e0 → 1e-12). */
function logBar(err: number): number {
  if (err <= 0) return 0.02;
  const decades = -Math.log10(err);
  return Math.min(1, Math.max(0.02, 1 - decades / 12));
}

/* ------------------------------------------------------------------ */

function BenchBar({
  name,
  detail,
  relative,
  max,
  highlight,
  runKey,
}: {
  name: string;
  detail: string;
  relative: number;
  max: number;
  highlight: boolean;
  runKey: number;
}) {
  const reduce = useReducedMotion();
  const pct = Math.max(2.5, (relative / max) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn("text-[12.5px]", highlight ? "text-fg" : "text-fg-muted")}>{name}</span>
        <span className={cn("metric font-mono text-[11px]", highlight ? "text-signal-cyan" : "text-fg-subtle")}>
          {relative.toFixed(relative < 10 ? 2 : 1)}× time
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-fg/[0.05]">
        <motion.div
          key={runKey}
          className={cn("h-full rounded-full", highlight ? "bg-signal-cyan" : "bg-white/25")}
          initial={{ width: reduce ? `${pct}%` : "0%" }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduce ? 0 : highlight ? 0.35 : 1.3, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="truncate font-mono text-[10.5px] text-fg-subtle">{detail}</span>
    </div>
  );
}

function Experiment({ experiment, runKey }: { experiment: LayoutExperiment; runKey: number }) {
  const max = Math.max(experiment.baseline.relative, experiment.optimized.relative);
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] text-fg-subtle">{experiment.question}</span>
        <span className="flex items-baseline gap-1">
          <span className="metric text-[20px] font-semibold tracking-display text-fg">{experiment.result}</span>
          <span className="font-mono text-[10.5px] text-fg-subtle">{experiment.resultLabel}</span>
        </span>
      </div>
      <BenchBar {...experiment.baseline} max={max} highlight={false} runKey={runKey} />
      <BenchBar {...experiment.optimized} max={max} highlight runKey={runKey} />
    </div>
  );
}

export function NumGradBench() {
  const [activeId, setActiveId] = useState<LayoutExperiment["id"]>("vectorization");
  const [runKey, setRunKey] = useState(0);
  const [exp, setExp] = useState(5);
  const sliderId = useId();
  const tabsId = useId();
  const fd = useFiniteDifference(exp);
  const experiment = numgradExperiments.find((e) => e.id === activeId) ?? numgradExperiments[0];
  const withinTolerance = fd.centralErr < 1e-6;
  // Achievement: the user moved the slider and landed on the optimal step size.
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current) return;
    let best = 1;
    let bestErr = Infinity;
    for (let k = 1; k <= 9; k++) {
      const h = 10 ** -k;
      const e = Math.abs((f(X0 + h) - f(X0 - h)) / (2 * h) - fPrime(X0));
      if (e < bestErr) {
        bestErr = e;
        best = k;
      }
    }
    if (exp === best) achievements.unlock("precision");
  }, [exp]);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Benchmark experiment" className="flex rounded-lg border border-line bg-canvas/60 p-0.5">
          {numgradExperiments.map((e) => {
            const selected = e.id === activeId;
            return (
              <button
                key={e.id}
                id={`${tabsId}-tab-${e.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${tabsId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  setActiveId(e.id);
                  setRunKey((k) => k + 1);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const idx = numgradExperiments.findIndex((x) => x.id === activeId);
                  const next = numgradExperiments[(idx + (event.key === "ArrowRight" ? 1 : -1) + numgradExperiments.length) % numgradExperiments.length];
                  setActiveId(next.id);
                  setRunKey((k) => k + 1);
                  document.getElementById(`${tabsId}-tab-${next.id}`)?.focus();
                }}
                className={cn(
                  "relative h-7 rounded-md px-2.5 font-mono text-[11px] transition-colors",
                  selected ? "text-fg" : "text-fg-subtle hover:text-fg-muted",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="numgrad-tab"
                    className="absolute inset-0 rounded-md bg-fg/[0.07]"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative">{e.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 font-mono text-[10.5px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          Re-run
        </button>
      </div>

      <div
        id={`${tabsId}-panel`}
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-${experiment.id}`}
        className="rounded-lg border border-line bg-canvas/60 p-3.5"
      >
        <Experiment experiment={experiment} runKey={runKey} />
      </div>

      {/* Live central-difference lab */}
      <div className="rounded-lg border border-line bg-canvas/60 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="mono-label flex items-center gap-1.5">
            <Sigma className="h-3 w-3" strokeWidth={1.75} aria-hidden />
            Live gradient check
          </span>
          <span className="font-mono text-[10.5px] text-fg-subtle">f(x) = sin(x)·x² · x₀ = {X0}</span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <label htmlFor={sliderId} className="shrink-0 font-mono text-[11px] text-fg-muted">
            h = <span className="metric text-fg">1e-{exp}</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={1}
            max={9}
            step={1}
            value={exp}
            onChange={(e) => {
              touched.current = true;
              setExp(Number(e.target.value));
            }}
            className="h-4 w-full cursor-pointer accent-signal-cyan"
            aria-valuetext={`step size 1e-${exp}`}
          />
        </div>

        <div className="mt-3 grid gap-2 font-mono text-[11px]">
          {[
            { label: "forward  O(h)", err: fd.forwardErr, accent: false },
            { label: "central  O(h²)", err: fd.centralErr, accent: true },
          ].map((row) => (
            <div key={row.label} className="grid grid-cols-[104px_1fr_64px] items-center gap-2">
              <span className="whitespace-pre text-fg-subtle">{row.label}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-fg/[0.05]">
                <motion.div
                  className={cn("h-full rounded-full", row.accent ? "bg-signal-emerald" : "bg-white/25")}
                  initial={false}
                  animate={{ width: `${logBar(row.err) * 100}%` }}
                  transition={{ duration: 0.25 }}
                />
              </div>
              <span className={cn("metric text-right", row.accent ? "text-fg" : "text-fg-muted")}>{sci(row.err)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[11.5px] leading-snug text-fg-subtle">
          Absolute error vs. the analytical derivative.{" "}
          {withinTolerance ? (
            <span className="text-signal-emerald">Central difference is within the 1e-6 tolerance.</span>
          ) : exp >= 8 ? (
            <span className="text-signal-amber">Too small: floating-point cancellation now dominates.</span>
          ) : (
            <span className="text-signal-amber">Truncation error still dominates. Shrink h.</span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="chip">
          <Gauge className="h-3 w-3 text-signal-cyan" strokeWidth={1.75} aria-hidden />
          FD error <span className="metric text-fg">&lt;10⁻⁶</span>
        </span>
        <span className="chip">
          <ShieldCheck className="h-3 w-3 text-signal-emerald" strokeWidth={1.75} aria-hidden />
          MAD outlier detection <span className="metric text-fg">95%+</span>
        </span>
      </div>
    </div>
  );
}
