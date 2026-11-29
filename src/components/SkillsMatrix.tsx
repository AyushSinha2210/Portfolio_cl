"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { projects, skillGroups } from "@/data/portfolio";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { achievements } from "@/lib/achievements";
import { cn } from "@/lib/utils";

/** Normalizes names so "Apache Kafka" in skills matches "Apache Kafka" in a project stack, etc. */
const normalize = (s: string) => s.toLowerCase().replace(/\s*\(.*\)$/, "").trim();

export function SkillsMatrix() {
  const [filter, setFilter] = useState<string>("all");

  // Map each skill to the flagship projects that actually ship it.
  const shippedIn = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of projects) {
      for (const tech of p.stack) {
        const key = normalize(tech);
        map.set(key, [...(map.get(key) ?? []), p.name]);
      }
    }
    return map;
  }, []);

  const total = skillGroups.reduce((n, g) => n + g.items.length, 0);
  const visibleGroups = filter === "all" ? skillGroups : skillGroups.filter((g) => g.id === filter);
  const visibleCount = visibleGroups.reduce((n, g) => n + g.items.length, 0);

  const filters = [{ id: "all", label: "All", count: total }].concat(
    skillGroups.map((g) => ({ id: g.id, label: g.label, count: g.items.length })),
  );

  return (
    <section id="stack" aria-labelledby="stack-title" className="relative py-20 sm:py-28">
      <div className="shell">
        <SectionHeader
          id="stack-title"
          index="02"
          eyebrow="The toolbox"
          title="The toolbox, by layer."
          description="Inventory, grouped by where each tool sits in a system. Hover a highlighted tool to see which flagship project ships it."
          annotation={`§02 · <SkillsMatrix /> · ${total} entries`}
        />

        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter capabilities">
            {filters.map((f) => {
              const selected = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "relative inline-flex h-8 items-center gap-2 rounded-full border px-3.5 font-mono text-[12px] lowercase transition-colors",
                    selected
                      ? "border-signal-cyan/60 text-fg"
                      : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="skills-filter"
                      className="absolute inset-0 rounded-full bg-signal-cyan/[0.12]"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{f.label}</span>
                  <span className="metric relative font-mono text-[10.5px] text-fg-subtle">{f.count}</span>
                </button>
              );
            })}
            <span className="ml-auto hidden items-center gap-1.5 font-mono text-[10.5px] text-fg-subtle sm:flex">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal-cyan" />
              shipped in flagship project
            </span>
          </div>

          <SpotlightCard
            blueprint={{ label: "<SkillsMatrix />", note: `filter=${filter} · ${visibleCount}/${total}` }}
            innerClassName="divide-y divide-line"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {visibleGroups.map((group) => (
                <motion.div
                  key={group.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid gap-3 p-4 sm:grid-cols-[240px_1fr] sm:items-start sm:gap-6 sm:p-6"
                >
                  <div className="flex items-center gap-2.5 sm:pt-1">
                    <span className="w-10 font-mono text-[10.5px] text-fg-subtle">{group.short}</span>
                    <h3 className="display text-[22px] leading-none text-fg">{group.label}</h3>
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => {
                      const used = shippedIn.get(normalize(item));
                      return (
                        <li
                          key={item}
                          className="group/skill relative"
                          onPointerEnter={used ? () => achievements.track("tools", item) : undefined}
                          onFocus={used ? () => achievements.track("tools", item) : undefined}
                        >
                          <span
                            tabIndex={used ? 0 : undefined}
                            className={cn(
                              "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition-[colors,transform] duration-150 hover:-translate-y-0.5",
                              used
                                ? "cursor-default border-signal-cyan/40 bg-signal-cyan/[0.08] text-fg"
                                : "border-line bg-fg/[0.015] text-fg-muted hover:border-line-strong hover:text-fg",
                            )}
                          >
                            {used && <span aria-hidden className="h-1 w-1 rounded-full bg-signal-cyan" />}
                            {item}
                            {used && <span className="sr-only"> (shipped in {used.join(", ")})</span>}
                          </span>
                          {used && (
                            <span
                              aria-hidden
                              className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 w-max max-w-[240px] translate-y-1 rounded-md sm:left-1/2 sm:max-w-none sm:-translate-x-1/2 sm:whitespace-nowrap border border-line-strong bg-surface-raised px-2.5 py-1.5 font-mono text-[10.5px] text-fg-muted opacity-0 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.8)] transition-[opacity,transform] duration-150 group-hover/skill:translate-y-0 group-hover/skill:opacity-100 group-focus-within/skill:translate-y-0 group-focus-within/skill:opacity-100"
                            >
                              <span className="text-fg-subtle">where used → </span>
                              <span className="text-signal-cyan">{used.join(" · ")}</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              ))}
            </AnimatePresence>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}
