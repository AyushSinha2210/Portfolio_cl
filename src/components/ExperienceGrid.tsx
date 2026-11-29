"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Award, Cpu, GraduationCap, Trophy, Users, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import { education, experience, type ExperienceItem } from "@/data/portfolio";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { cn } from "@/lib/utils";

const kindMeta: Record<ExperienceItem["kind"], { icon: LucideIcon; label: string }> = {
  leadership: { icon: Users, label: "Leadership" },
  competitive: { icon: Trophy, label: "Competitive programming" },
  credential: { icon: Award, label: "Certification" },
  education: { icon: GraduationCap, label: "Education" },
};

const layout: Record<string, string> = {
  iothinc: "",
  competitive: "lg:max-w-[720px]",
  "ml-cert": "lg:max-w-[720px]",
  education: "",
};

function CardHeader({ item }: { item: ExperienceItem }) {
  const meta = kindMeta[item.kind];
  const Icon = meta.icon;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="mono-label flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
        {meta.label}
      </span>
      {item.period && <span className="metric font-mono text-[11px] text-fg-subtle">{item.period}</span>}
    </div>
  );
}

function LeadershipCard({ item }: { item: ExperienceItem }) {
  return (
    <div className="flex h-full flex-col gap-5 p-5 sm:p-6">
      <CardHeader item={item} />
      <div>
        <h3 className="display text-[30px] leading-[1.02] text-fg sm:text-[36px]">{item.title}</h3>
        <p className="mt-1 text-[14px] text-fg-muted">{item.org}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {item.points.map((point) => (
          <li key={point} className="flex gap-3 text-[13.5px] leading-relaxed text-fg-muted">
            <span aria-hidden className="mt-[1px] shrink-0 font-hand text-[18px] leading-none text-signal-cyan">✓</span>
            {point}
          </li>
        ))}
      </ul>
      {item.tags && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Focus areas">
          {item.tags.map((tag) => (
            <li key={tag} className="chip">
              {/^(ESP|STM)\d+/.test(tag) && <Cpu className="h-3 w-3" strokeWidth={1.5} aria-hidden />}
              {tag}
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-line pt-5">
        {item.metrics.map((m) => (
          <div key={m.label}>
            <dt className="sr-only">{m.label}</dt>
            <dd>
              <span className="display metric block text-[34px] leading-none text-fg">{m.value}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-fg-subtle">{m.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function CompactCard({ item }: { item: ExperienceItem }) {
  return (
    <div className="flex h-full flex-col gap-4 p-5">
      <CardHeader item={item} />
      <div>
        <h3 className="display text-[24px] leading-[1.05] text-fg">{item.title}</h3>
        <p className="mt-1 text-[13px] text-fg-muted">{item.org}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {item.points.map((point) => (
          <li key={point} className="text-[13px] leading-relaxed text-fg-muted">
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-3">
        {item.metrics[0] ? (
          <p>
            <span className="display metric block text-[30px] leading-none text-fg">
              {item.metrics[0].value}
            </span>
            <span className="text-[11.5px] text-fg-subtle">{item.metrics[0].label}</span>
          </p>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-signal-emerald">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal-emerald" />
            Completed
          </span>
        )}
        {item.link && (
          <a
            href={item.link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12.5px] text-fg-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg"
          >
            {item.link.label}
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}

function EducationCard({ item }: { item: ExperienceItem }) {
  const ratio = education.cgpa.value / education.cgpa.scale;
  return (
    <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-center md:gap-10">
      <div className="flex flex-col gap-3">
        <CardHeader item={item} />
        <div>
          <h3 className="display text-[26px] leading-[1.05] text-fg">{item.title}</h3>
          <p className="mt-1 text-[13.5px] text-fg-muted">
            {education.specialization} · {item.org}
          </p>
        </div>
      </div>
      <div className="min-w-[220px]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="mono-label">CGPA</span>
          <span className="display metric text-[34px] leading-none text-fg">
            {education.cgpa.value.toFixed(2)}
            <span className="ml-1 font-mono text-[12px] font-normal text-fg-subtle">/ {education.cgpa.scale}</span>
          </span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-fg/[0.08]"
          role="img"
          aria-label={`CGPA ${education.cgpa.value} out of ${education.cgpa.scale}`}
        >
          <div className="h-full rounded-full bg-signal-emerald" style={{ width: `${ratio * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

function TimelineEntry({ item, index }: { item: ExperienceItem; index: number }) {
  const meta = kindMeta[item.kind];
  const Icon = meta.icon;
  return (
    <li className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-4 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-6">
      {/* Node on the rail */}
      <div className="relative flex justify-center pt-6">
        <span
          aria-hidden
          className="relative z-[1] grid h-7 w-7 place-items-center rounded-full border border-line-strong bg-canvas text-fg-subtle sm:h-9 sm:w-9"
        >
          <motion.span
            className="absolute -inset-px rounded-full border border-signal-cyan/70"
            initial={{ opacity: 0, scale: 0.7 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-45% 0px -45% 0px" }}
            transition={{ duration: 0.4 }}
          />
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
        </span>
      </div>
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
        className={cn("min-w-0", layout[item.id])}
      >
        <SpotlightCard blueprint={{ label: `<LogEntry kind="${item.kind}" />` }}>
          {item.kind === "leadership" ? (
            <LeadershipCard item={item} />
          ) : item.kind === "education" ? (
            <EducationCard item={item} />
          ) : (
            <CompactCard item={item} />
          )}
        </SpotlightCard>
      </motion.div>
    </li>
  );
}

export function ExperienceGrid() {
  const listRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.75", "end 0.55"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });

  return (
    <section id="experience" aria-labelledby="experience-title" className="relative py-20 sm:py-28">
      <div className="shell">
        <SectionHeader
          id="experience-title"
          index="03"
          eyebrow="The logbook"
          title="Leadership, practice & proof."
          description="Experience and credentials. The rail fills as you read."
          annotation="§03 · <Logbook /> · scroll-linked rail"
        />
        <ol ref={listRef} className="relative flex flex-col gap-5">
          <span
            aria-hidden
            className="absolute bottom-6 left-[13.5px] top-6 w-px bg-line-strong sm:left-[21.5px]"
          />
          <motion.span
            aria-hidden
            className="absolute bottom-6 left-[13px] top-6 w-[2px] origin-top bg-gradient-to-b from-signal-cyan via-signal-cyan to-signal-emerald sm:left-[21px]"
            style={{ scaleY: fill }}
          />
          {experience.map((item, i) => (
            <TimelineEntry key={item.id} item={item} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}
