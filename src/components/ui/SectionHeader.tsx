"use client";

import { WordReveal } from "@/components/motion/Effects";
import type { ReactNode } from "react";

interface SectionHeaderProps {
  index: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  annotation?: string;
  id?: string;
}

/**
 * Editorial section opener: an ink rule with a figure caption, a large serif
 * title and an optional standfirst. The section number is printed as an
 * oversized halftone numeral behind the rule.
 */
export function SectionHeader({ index, eyebrow, title, description, annotation, id }: SectionHeaderProps) {
  return (
    <header className="relative mb-10 sm:mb-14">
      <div className="flex items-center gap-4 border-t border-line-strong pt-3">
        <span className="fig metric text-fg-muted">fig. {index}</span>
        <span aria-hidden className="h-px w-6 bg-signal-cyan" />
        <span className="fig">{eyebrow.toLowerCase()}</span>
        {annotation && (
          <span
            aria-hidden
            className="bp-only absolute right-0 top-3 hidden font-mono text-[10px] text-[color:var(--blueprint-ink)] sm:block"
          >
            {annotation}
          </span>
        )}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
        <h2 id={id} className="display max-w-3xl text-[40px] leading-[0.98] text-fg sm:text-[56px] lg:text-[64px]">
          <WordReveal text={title} />
        </h2>
        {description && (
          <p className="max-w-md text-[15px] leading-relaxed text-fg-muted lg:justify-self-end lg:pb-2">
            {description}
          </p>
        )}
      </div>
      <span
        aria-hidden
        className="display pointer-events-none absolute -top-16 right-0 hidden select-none text-[200px] italic leading-none text-transparent opacity-40 sm:block"
        style={{
          backgroundImage: "radial-gradient(rgb(var(--c-cyan)) 40%, transparent 46%)",
          backgroundSize: "5px 5px",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
        }}
      >
        {index}
      </span>
    </header>
  );
}
