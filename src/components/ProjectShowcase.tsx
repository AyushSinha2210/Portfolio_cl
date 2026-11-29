"use client";

import { ArrowUpRight, PanelRightOpen } from "lucide-react";
import type { ComponentType } from "react";
import { projects, type Project, type ProjectId } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { MarginNote, ScrollRise, Stamp } from "@/components/motion/Effects";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { DaedalusPipeline } from "@/components/widgets/DaedalusPipeline";
import { LogCleanseConsole } from "@/components/widgets/LogCleanseConsole";
import { NumGradBench } from "@/components/widgets/NumGradBench";

const widgets: Record<ProjectId, ComponentType> = {
  daedalus: DaedalusPipeline,
  numgrad: NumGradBench,
  logcleanse: LogCleanseConsole,
};

function ProjectCard({ project }: { project: Project }) {
  const { openProject } = useApp();
  const Widget = widgets[project.id];
  const headingId = `project-${project.id}-title`;

  return (
    <SpotlightCard
      as="article"
      aria-labelledby={headingId}
      blueprint={{ label: project.blueprint.component, note: project.blueprint.annotation }}
      innerClassName="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-10"
    >
      {/* Narrative */}
      <div className="relative flex min-w-0 flex-col">
        <Stamp label={project.stamp} className="absolute right-0 top-9 sm:right-2 lg:right-4" />
        <div className="flex items-center gap-3">
          <span className="fig metric text-fg-muted">fig. {project.index}</span>
          <span aria-hidden className="h-px w-6 bg-signal-cyan" />
          <span className="fig truncate">{project.category.toLowerCase()}</span>
        </div>

        <h3 id={headingId} className="display mt-5 text-[40px] leading-[0.95] text-fg sm:text-[52px]">
          <button
            type="button"
            onClick={() => openProject(project.id)}
            data-text={project.name}
            className="riso-text text-left transition-colors hover:text-signal-cyan"
          >
            {project.name}
          </button>
        </h3>
        <p className="mt-3 font-hand text-[22px] leading-tight text-signal-emerald">{project.title}</p>

        <p className="mt-4 text-[14.5px] leading-relaxed text-fg-muted">{project.summary}</p>

        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tech stack">
          {project.stack.map((tech) => (
            <li key={tech} className="chip">
              {tech}
            </li>
          ))}
        </ul>

        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-5">
          {project.highlights.map((h) => (
            <div key={h.label} className="min-w-0">
              <dt className="sr-only">{h.label}</dt>
              <dd>
                <span className="display metric block text-[32px] leading-none text-fg">{h.value}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-fg-subtle">{h.label}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-2 lg:mt-auto lg:pt-6">
          <button type="button" className="btn-primary" onClick={() => openProject(project.id)}>
            <PanelRightOpen className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Engineering case study
          </button>
          <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            <GitHubIcon size={14} />
            Source
            <ArrowUpRight className="h-3 w-3 text-fg-subtle" strokeWidth={1.75} aria-hidden />
          </a>
        </div>
      </div>

      {/* Interactive preview */}
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-end justify-between gap-4 px-1">
          <MarginNote>{project.notes[0]}</MarginNote>
          {project.notes[1] && (
            <MarginNote className="hidden text-right sm:flex" delay={0.2}>
              {project.notes[1]}
            </MarginNote>
          )}
        </div>
        <div className="min-w-0 flex-1 rounded-lg border border-line-strong bg-canvas/60 p-3.5 sm:p-4">
          <Widget />
        </div>
      </div>
    </SpotlightCard>
  );
}

export function ProjectShowcase() {
  return (
    <section id="work" aria-labelledby="work-title" className="relative py-20 sm:py-28">
      <div className="shell">
        <SectionHeader
          id="work-title"
          index="01"
          eyebrow="Selected work"
          title="Three systems, each running live on the page."
          description="Every card runs a working slice of the system in your browser. Open the case study for the architecture, the trade-offs, and the benchmarks."
          annotation="§01 · <ProjectShowcase /> · 3 nodes"
        />
        <div className="flex flex-col gap-6">
          {projects.map((project) => (
            <ScrollRise key={project.id}>
              <ProjectCard project={project} />
            </ScrollRise>
          ))}
        </div>
      </div>
    </section>
  );
}
