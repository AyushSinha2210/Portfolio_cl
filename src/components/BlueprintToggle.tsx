"use client";

import { useApp } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";

/**
 * `[ ] SYS_TELEMETRY` switch. Turning it on reveals grid hairlines,
 * live component dimensions and architecture annotations site-wide.
 */
export function BlueprintToggle({ compact = false }: { compact?: boolean }) {
  const { blueprint, toggleBlueprint } = useApp();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={blueprint}
      aria-label="Blueprint mode: reveal system telemetry and architecture annotations"
      title="Blueprint mode"
      onClick={toggleBlueprint}
      className={cn(
        "group inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] tracking-[0.04em] transition-colors duration-150",
        blueprint
          ? "border-signal-cyan/40 bg-signal-cyan/[0.08] text-signal-cyan"
          : "border-line-strong text-fg-muted hover:border-signal-cyan hover:text-fg",
      )}
    >
      <span aria-hidden className="metric inline-flex w-[3ch] justify-center">
        [{blueprint ? "x" : " "}]
      </span>
      <span>{compact ? "SYS" : "SYS_TELEMETRY"}</span>
      {blueprint && (
        <span aria-hidden className="relative ml-0.5 flex h-1.5 w-1.5">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-signal-cyan" />
          <span className="relative h-1.5 w-1.5 rounded-full bg-signal-cyan" />
        </span>
      )}
    </button>
  );
}
