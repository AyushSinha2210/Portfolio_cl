"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Boxes, Gauge, Scale, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { projects, type Project } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "architecture", label: "Architecture", icon: Boxes },
  { id: "decisions", label: "Engineering Decisions", icon: Scale },
  { id: "benchmarks", label: "Benchmarks", icon: Gauge },
] as const;

type TabId = (typeof TABS)[number]["id"];

const ease = [0.22, 1, 0.36, 1] as const;

function ArchitectureTab({ project }: { project: Project }) {
  const { architecture } = project.caseStudy;
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[14px] leading-relaxed text-fg-muted">{architecture.overview}</p>

      <ol className="relative flex flex-col" aria-label="Component flow">
        {architecture.nodes.map((node, i) => (
          <li key={node.name} className="relative flex flex-col items-stretch">
            <div className="relative rounded-lg border border-line bg-canvas/70 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-fg">{node.name}</span>
                <span className="metric font-mono text-[10.5px] text-fg-subtle">
                  N{String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{node.role}</p>
            </div>
            {i < architecture.nodes.length - 1 && (
              <div aria-hidden className="flex h-7 items-center justify-center">
                <ArrowDown className="h-3.5 w-3.5 text-signal-cyan/70" strokeWidth={1.5} />
              </div>
            )}
          </li>
        ))}
      </ol>

      <div>
        <p className="mono-label mb-2">Stack</p>
        <ul className="flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <li key={tech} className="chip">
              {tech}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function DecisionsTab({ project }: { project: Project }) {
  return (
    <ol className="flex flex-col gap-3">
      {project.caseStudy.decisions.map((d, i) => (
        <li key={d.title} className="rounded-lg border border-line bg-canvas/70 p-4">
          <div className="flex items-baseline gap-3">
            <span className="metric font-mono text-[11px] text-fg-subtle">D{i + 1}</span>
            <h4 className="text-[14px] font-medium text-fg">{d.title}</h4>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">{d.rationale}</p>
          <p className="mt-3 flex gap-2 border-t border-dashed border-line pt-3 text-[12.5px] leading-relaxed text-fg-subtle">
            <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.08em] text-signal-amber">
              Trade-off
            </span>
            <span>{d.tradeoff}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

function BenchmarksTab({ project }: { project: Project }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{project.name} benchmarks</caption>
        <thead>
          <tr className="border-b border-line bg-fg/[0.02]">
            <th scope="col" className="mono-label px-3.5 py-2.5 font-normal">
              Metric
            </th>
            <th scope="col" className="mono-label px-3.5 py-2.5 text-right font-normal">
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {project.caseStudy.benchmarks.map((b) => (
            <tr key={b.metric} className="border-b border-line last:border-0">
              <th scope="row" className="px-3.5 py-3 align-top font-normal">
                <span className="block text-[13.5px] text-fg">{b.metric}</span>
                <span className="mt-0.5 block text-[12px] text-fg-subtle">{b.context}</span>
              </th>
              <td className="metric whitespace-nowrap px-3.5 py-3 text-right align-top font-mono text-[14px] text-signal-cyan">
                {b.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CaseStudyDrawer() {
  const { activeProject, closeProject, openProject } = useApp();
  const project = projects.find((p) => p.id === activeProject) ?? null;
  const [tab, setTab] = useState<TabId>("architecture");
  const tabsId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset to the first tab whenever a different project opens.
  useEffect(() => {
    if (activeProject) {
      setTab("architecture");
      scrollRef.current?.scrollTo({ top: 0 });
    }
  }, [activeProject]);

  const index = project ? projects.findIndex((p) => p.id === project.id) : -1;
  const prev = index > 0 ? projects[index - 1] : null;
  const next = index >= 0 && index < projects.length - 1 ? projects[index + 1] : null;

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const current = TABS.findIndex((t) => t.id === tab);
    let target = current;
    if (event.key === "ArrowRight") target = (current + 1) % TABS.length;
    if (event.key === "ArrowLeft") target = (current - 1 + TABS.length) % TABS.length;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = TABS.length - 1;
    setTab(TABS[target].id);
    document.getElementById(`${tabsId}-${TABS[target].id}`)?.focus();
  };

  return (
    <Dialog.Root open={project !== null} onOpenChange={(open) => !open && closeProject()}>
      <AnimatePresence>
        {project && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={`${tabsId}-desc`}>
              <motion.aside
                className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[600px] flex-col border-l border-line-strong bg-surface shadow-[-24px_0_80px_-24px_rgba(0,0,0,0.9)] focus:outline-none"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.38, ease }}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5 sm:px-7">
                  <div className="min-w-0">
                    <p className="mono-label flex items-center gap-2">
                      <span className="metric">{project.index}</span>
                      <span aria-hidden className="h-px w-5 bg-line-strong" />
                      Engineering case study
                    </p>
                    <Dialog.Title className="mt-2 text-[24px] font-semibold leading-tight text-fg">
                      {project.name}
                    </Dialog.Title>
                    <p className="mt-0.5 text-[13.5px] text-fg-muted">{project.title}</p>
                  </div>
                  <Dialog.Close
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2 text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                    aria-label="Close case study"
                  >
                    <span className="kbd hidden sm:inline-flex">esc</span>
                    <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </Dialog.Close>
                </div>

                {/* Tabs */}
                <div
                  role="tablist"
                  aria-label="Case study sections"
                  className="thin-scroll flex gap-1 overflow-x-auto border-b border-line px-4 sm:px-6"
                >
                  {TABS.map((t) => {
                    const selected = t.id === tab;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        id={`${tabsId}-${t.id}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`${tabsId}-panel`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setTab(t.id)}
                        onKeyDown={onTabKey}
                        className={cn(
                          "relative flex h-11 shrink-0 items-center gap-1.5 px-2.5 text-[13px] transition-colors",
                          selected ? "text-fg" : "text-fg-subtle hover:text-fg-muted",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                        {t.label}
                        {selected && (
                          <motion.span
                            layoutId="drawer-tab"
                            className="absolute inset-x-1.5 -bottom-px h-px bg-signal-cyan"
                            transition={{ type: "spring", stiffness: 500, damping: 40 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Body */}
                <div ref={scrollRef} className="thin-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-7">
                  <section aria-label="Problem" className="mb-6">
                    <p className="mono-label mb-2">Problem</p>
                    <p id={`${tabsId}-desc`} className="text-[14px] leading-relaxed text-fg">
                      {project.caseStudy.problem}
                    </p>
                  </section>

                  <div
                    id={`${tabsId}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-${tab}`}
                    tabIndex={0}
                    className="focus-visible:outline-offset-4"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`${project.id}-${tab}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                      >
                        {tab === "architecture" && <ArchitectureTab project={project} />}
                        {tab === "decisions" && <DecisionsTab project={project} />}
                        {tab === "benchmarks" && <BenchmarksTab project={project} />}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3 sm:px-7">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost h-8 text-[12.5px]"
                  >
                    <GitHubIcon size={14} />
                    <span className="hidden font-mono text-[11.5px] sm:inline">{project.repoSlug}</span>
                    <span className="sm:hidden">Source</span>
                    <ArrowUpRight className="h-3 w-3 text-fg-subtle" strokeWidth={1.75} aria-hidden />
                  </a>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!prev}
                      onClick={() => prev && openProject(prev.id)}
                      className="btn-ghost h-8 px-2 disabled:pointer-events-none disabled:opacity-30"
                      aria-label={prev ? `Previous case study: ${prev.name}` : "No previous case study"}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={!next}
                      onClick={() => next && openProject(next.id)}
                      className="btn-ghost h-8 px-2.5 text-[12.5px] disabled:pointer-events-none disabled:opacity-30"
                      aria-label={next ? `Next case study: ${next.name}` : "No next case study"}
                    >
                      {next && <span className="hidden sm:inline">{next.name}</span>}
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                    </button>
                  </div>
                </div>
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
