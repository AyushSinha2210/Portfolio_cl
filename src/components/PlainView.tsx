"use client";

import { education, experience, profile, projects, skillGroups } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";

/**
 * "Skip the show": the whole portfolio as a single readable page.
 * No canvas, no motion, no audio, no hunt. Just the facts.
 */
export function PlainView() {
  const { setPlain, openProject } = useApp();

  return (
    <main id="top" className="relative z-[1] mx-auto max-w-[720px] px-4 pb-24 pt-28 text-[15px] leading-relaxed text-fg-muted">
      <p className="font-mono text-[11px] text-fg-subtle">
        the plain version ·{" "}
        <button type="button" onClick={() => setPlain(false)} className="underline underline-offset-4 hover:text-fg">
          show me the show
        </button>
      </p>

      <h1 className="mt-6 text-[36px] font-semibold leading-tight text-fg">{profile.name}</h1>
      <p className="mt-1 text-fg">{profile.role}</p>
      <p className="mt-4">{profile.summary}</p>
      <p className="mt-4 font-mono text-[13px]">
        {education.degree} ({education.specialization}), {education.institution}, {education.period} · CGPA{" "}
        {education.cgpa.value.toFixed(2)} / {education.cgpa.scale}
      </p>

      <section id="work" className="mt-12">
        <h2 className="text-[20px] font-semibold text-fg">Work</h2>
        <ul className="mt-4 flex flex-col gap-8">
          {projects.map((p) => (
            <li key={p.id}>
              <h3 className="font-medium text-fg">
                {p.name} · <span className="font-normal text-fg-muted">{p.title}</span>
              </h3>
              <p className="mt-1">{p.summary}</p>
              <p className="mt-2 font-mono text-[12.5px] text-fg-subtle">{p.stack.join(" · ")}</p>
              <ul className="mt-2 grid gap-x-6 font-mono text-[12.5px] sm:grid-cols-2">
                {p.highlights.map((h) => (
                  <li key={h.label}>
                    <span className="text-fg">{h.value}</span> {h.label}
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex flex-wrap gap-4 text-[13.5px]">
                <button type="button" onClick={() => openProject(p.id)} className="text-fg underline underline-offset-4">
                  read the case study
                </button>
                <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-fg">
                  github.com/{p.repoSlug}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="experience" className="mt-12">
        <h2 className="text-[20px] font-semibold text-fg">Logbook</h2>
        <ul className="mt-4 flex flex-col gap-5">
          {experience.map((e) => (
            <li key={e.id}>
              <p className="font-medium text-fg">
                {e.title} · <span className="font-normal text-fg-muted">{e.org}</span>
                {e.period && <span className="font-mono text-[12.5px] text-fg-subtle"> · {e.period}</span>}
              </p>
              <ul className="mt-1 list-disc pl-5">
                {e.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="stack" className="mt-12">
        <h2 className="text-[20px] font-semibold text-fg">Toolbox</h2>
        <dl className="mt-4 flex flex-col gap-2">
          {skillGroups.map((g) => (
            <div key={g.id} className="sm:flex sm:gap-3">
              <dt className="shrink-0 font-medium text-fg sm:w-44">{g.label}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="contact" className="mt-12">
        <h2 className="text-[20px] font-semibold text-fg">Contact</h2>
        <ul className="mt-4 flex flex-col gap-1.5 font-mono text-[13.5px]">
          <li>
            email ·{" "}
            <a href={`mailto:${profile.email}`} className="text-fg underline underline-offset-4">
              {profile.email}
            </a>
          </li>
          <li>
            phone ·{" "}
            <a href={profile.phoneHref} className="text-fg underline underline-offset-4">
              {profile.phone}
            </a>
          </li>
          {profile.socials.map((s) => (
            <li key={s.id}>
              {s.label.toLowerCase()} ·{" "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-4">
                {s.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </a>
            </li>
          ))}
          {profile.resumeUrl && (
            <li>
              resume ·{" "}
              <a href={profile.resumeUrl} className="text-fg underline underline-offset-4">
                resume.pdf
              </a>
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}
