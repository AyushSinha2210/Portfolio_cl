"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Activity, FlaskConical, MemoryStick, ShieldAlert, ShieldCheck, Sigma, Terminal } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { logcleanseReference } from "@/data/portfolio";
import { CATEGORY_LABEL, PAYLOADS, RULE_COUNT, sanitize, visualizeControl } from "@/lib/sanitizer";
import { achievements } from "@/lib/achievements";
import { cn } from "@/lib/utils";

const categoryTone = {
  sqli: "text-signal-rose border-signal-rose/30",
  xss: "text-signal-amber border-signal-amber/30",
  control: "text-signal-cyan border-signal-cyan/30",
  secret: "text-signal-emerald border-signal-emerald/30",
} as const;

export function LogCleanseConsole() {
  const [input, setInput] = useState(PAYLOADS[0].value);
  const [activePayload, setActivePayload] = useState<string | null>(PAYLOADS[0].id);
  const inputId = useId();

  const result = useMemo(() => sanitize(input), [input]);
  const rawView = useMemo(() => visualizeControl(input), [input]);
  const hasHidden = rawView !== input;
  // Achievement: a hand-written payload (not a preset) that the rules still catch.
  useEffect(() => {
    if (activePayload === null && input.length > 6 && result.isThreat) {
      const t = window.setTimeout(() => achievements.unlock("zero-day"), 600);
      return () => window.clearTimeout(t);
    }
  }, [activePayload, input, result.isThreat]);
  // Timing differs between server and client render; only show it after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="mono-label flex items-center gap-1.5">
          <Terminal className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          logcleanse · sanitizer
        </span>
        <span className="font-mono text-[10.5px] text-fg-subtle">
          <span className="metric text-fg-muted">{RULE_COUNT}</span> rules loaded
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sample payloads">
        {PAYLOADS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={activePayload === p.id}
            onClick={() => {
              setInput(p.value);
              setActivePayload(p.id);
              if (p.id !== "clean") achievements.track("payloads", p.id);
            }}
            className={cn(
              "h-7 rounded-md border px-2 font-mono text-[11px] transition-colors",
              activePayload === p.id
                ? "border-line-strong bg-fg/[0.07] text-fg"
                : "border-line text-fg-subtle hover:border-line-strong hover:text-fg-muted",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Console */}
      <div className="overflow-hidden rounded-lg border border-line bg-canvas/80 font-mono text-[11.5px]">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2 text-[10.5px] text-fg-subtle">
          <span aria-hidden className="text-signal-emerald">$</span>
          <span className="truncate">logcleanse --input access.log --stdin-record</span>
        </div>

        <div className="px-3 pt-2.5">
          <label htmlFor={inputId} className="text-[10px] uppercase tracking-[0.08em] text-fg-subtle">
            stdin · raw record
          </label>
          <textarea
            id={inputId}
            value={input}
            spellCheck={false}
            rows={3}
            onChange={(e) => {
              setInput(e.target.value);
              setActivePayload(null);
            }}
            className="thin-scroll mt-1 w-full resize-none bg-transparent leading-relaxed text-fg-muted outline-none placeholder:text-fg-subtle focus-visible:outline-none"
            placeholder="Paste a log line…"
          />
          {hasHidden && (
            <p className="mb-1 break-all text-[10.5px] leading-relaxed text-fg-subtle">
              <span className="text-signal-cyan">bytes:</span> {rawView}
            </p>
          )}
        </div>

        <div className="border-t border-dashed border-line px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.08em]">
            <span className="text-fg-subtle">stdout · sanitized</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={result.isThreat ? "threat" : result.blocked > 0 ? "redacted" : "clean"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={cn(
                  "flex items-center gap-1",
                  result.isThreat ? "text-signal-rose" : result.blocked > 0 ? "text-signal-amber" : "text-signal-emerald",
                )}
              >
                {result.isThreat ? (
                  <ShieldAlert className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                ) : (
                  <ShieldCheck className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                )}
                {result.isThreat ? "threat neutralized" : result.blocked > 0 ? "sanitized" : "clean"}
              </motion.span>
            </AnimatePresence>
          </div>
          <p className="mt-1 max-h-24 overflow-y-auto break-all leading-relaxed text-fg thin-scroll" aria-live="polite">
            {result.output || <span className="text-fg-subtle">(empty)</span>}
          </p>
        </div>

        <div className="flex min-h-[36px] flex-wrap items-center gap-1.5 border-t border-line px-3 py-2">
          {result.findings.length === 0 ? (
            <span className="text-[10.5px] text-fg-subtle">no patterns matched</span>
          ) : (
            result.findings.map((f) => (
              <span
                key={f.rule.id}
                className={cn("rounded border px-1.5 py-0.5 text-[10px]", categoryTone[f.rule.category])}
                title={f.rule.id}
              >
                {CATEGORY_LABEL[f.rule.category]} · {f.rule.label}
                {f.count > 1 && <span className="metric"> ×{f.count}</span>}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Telemetry */}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-2">
          <dt className="mono-label text-[10px]">Blocked</dt>
          <dd className="metric mt-0.5 text-[15px] font-semibold text-fg">
            {result.blocked}
            <span className="ml-1 font-mono text-[10px] font-normal text-fg-subtle">/ {RULE_COUNT} rules</span>
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-2">
          <dt className="mono-label flex items-center gap-1 text-[10px]">
            <Activity className="h-2.5 w-2.5" strokeWidth={2} aria-hidden />
            Throughput
          </dt>
          <dd className="metric mt-0.5 text-[15px] font-semibold text-fg">
            {logcleanseReference.throughput}
            <span className="ml-1 font-mono text-[10px] font-normal text-fg-subtle">rec/s</span>
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-2">
          <dt className="mono-label flex items-center gap-1 text-[10px]">
            <MemoryStick className="h-2.5 w-2.5" strokeWidth={2} aria-hidden />
            Peak mem
          </dt>
          <dd className="metric mt-0.5 text-[15px] font-semibold text-fg">
            {logcleanseReference.memory}
            <span className="ml-1 font-mono text-[10px] font-normal text-fg-subtle">{logcleanseReference.fileSize}</span>
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-2">
          <dt className="mono-label flex items-center gap-1 text-[10px]">
            <FlaskConical className="h-2.5 w-2.5" strokeWidth={2} aria-hidden />
            Tests
          </dt>
          <dd className="metric mt-0.5 text-[15px] font-semibold text-fg">
            {logcleanseReference.tests}
            <span className="ml-1 font-mono text-[10px] font-normal text-signal-emerald">{logcleanseReference.testPass}</span>
          </dd>
        </div>
      </dl>
      <p className="flex items-start gap-1.5 text-[11px] leading-snug text-fg-subtle">
        <Sigma className="mt-px h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden />
        <span>
          Rules run client-side in <span className="metric text-fg-muted">{mounted ? `${result.elapsedMs.toFixed(2)} ms` : "-- ms"}</span>.
          Throughput and memory figures are the CLI&apos;s CPython benchmarks: generator streaming with Welford&apos;s
          single-pass statistics.
        </span>
      </p>
    </div>
  );
}
