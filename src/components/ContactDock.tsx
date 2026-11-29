"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Copy, FileDown, Mail, MapPin, Phone, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { anomalies, navSections, profile } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { brandIcon } from "@/components/ui/BrandIcons";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { useIsMac } from "@/lib/hooks";
import { cn, scrollToSection } from "@/lib/utils";

function Row({
  icon,
  label,
  value,
  href,
  external,
  onCopy,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href: string;
  external?: boolean;
  onCopy?: () => void;
}) {
  return (
    <li className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-fg/[0.02] sm:px-5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line-strong text-fg-muted transition-colors group-hover:border-signal-cyan group-hover:text-signal-cyan">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mono-label text-[10px]">{label}</p>
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="block truncate text-[14px] text-fg transition-colors hover:text-signal-cyan"
        >
          {value}
        </a>
      </div>
      {onCopy ? (
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-strong px-3 font-mono text-[11px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          aria-label={`Copy ${label.toLowerCase()}`}
        >
          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
          <span className="hidden sm:inline">Copy</span>
        </button>
      ) : (
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-fg-subtle transition-colors group-hover:text-fg"
          strokeWidth={1.5}
          aria-hidden
        />
      )}
    </li>
  );
}

function Quarantine() {
  const { caught, resetHunt } = useApp();
  const total = anomalies.length;
  const next = anomalies.find((a) => !caught.includes(a.id));
  const nextSection = next ? navSections.find((n) => n.id === next.section) : null;
  const done = caught.length === total;

  return (
    <SpotlightCard
      className="h-full"
      blueprint={{ label: "<Quarantine />", note: `${caught.length}/${total} contained` }}
      innerClassName="flex h-full flex-col gap-4 p-5"
    >
      <div className="flex items-center justify-between">
        <span className="mono-label flex items-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 text-signal-rose" strokeWidth={1.5} aria-hidden />
          Quarantine
        </span>
        <span className="metric font-mono text-[11px] text-fg-subtle">
          {caught.length}/{total}
        </span>
      </div>

      <div>
        <p className="text-[13px] text-fg-muted">Rogue packets caught</p>
        <motion.p
          key={caught.length}
          initial={{ scale: 1.25, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="display metric origin-left text-[56px] leading-none"
        >
          {caught.length}
        </motion.p>
      </div>

      {/* Containment cells */}
      <div className="grid grid-cols-5 gap-1.5" aria-hidden>
        {anomalies.map((a) => {
          const isCaught = caught.includes(a.id);
          return (
            <motion.span
              key={a.id}
              className={cn(
                "grid h-10 place-items-center rounded-md border",
                isCaught ? "border-signal-rose/40 bg-signal-rose/[0.07]" : "border-dashed border-line-strong",
              )}
              animate={isCaught ? { scale: [1.15, 1] } : { scale: 1 }}
            >
              {isCaught && (
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-signal-rose">
                  <rect x="5" y="5" width="10" height="10" rx="1.5" transform="rotate(45 10 10)" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              )}
            </motion.span>
          );
        })}
      </div>

      <ul className="flex flex-col gap-1 font-mono text-[10.5px] text-fg-subtle">
        {caught.length === 0 && <li>no anomalies contained yet</li>}
        {anomalies
          .filter((a) => caught.includes(a.id))
          .map((a) => (
            <li key={a.id} className="flex gap-2">
              <span className="text-signal-emerald">contained</span>
              {a.signature}
            </li>
          ))}
      </ul>

      <p className="mt-auto font-hand text-[19px] leading-tight text-fg-muted">
        {done ? (
          <>
            network clean. nice work.{" "}
            <button type="button" onClick={resetHunt} className="text-signal-cyan underline underline-offset-4">
              release them again
            </button>
          </>
        ) : nextSection ? (
          <>
            something is loose in{" "}
            <button
              type="button"
              onClick={() => scrollToSection(nextSection.id)}
              className="text-signal-rose underline underline-offset-4"
            >
              §{nextSection.index} {nextSection.label.toLowerCase()}
            </button>
          </>
        ) : (
          <>
            something is loose near the{" "}
            <button type="button" onClick={() => scrollToSection("top")} className="text-signal-rose underline underline-offset-4">
              top of the page
            </button>
          </>
        )}
      </p>
    </SpotlightCard>
  );
}

export function ContactDock() {
  const { copy, setPaletteOpen, plain } = useApp();
  const isMac = useIsMac();

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative pb-28 pt-20 sm:pt-28">
      <div className="shell">
        <SectionHeader
          id="contact-title"
          index="06"
          eyebrow="End of the night"
          title="Want to talk?"
          description="Internships, research, or something distributed that needs to not fall over. Email is the fastest route; every channel below is one click to copy or open."
          annotation="§06 · <ContactDock /> · 5 channels"
        />

        <Reveal>
          <a
            href={`mailto:${profile.email}`}
            data-text={profile.email}
            className="riso-text display mb-12 inline-block break-all text-[clamp(30px,6.4vw,84px)] leading-none text-fg transition-colors hover:text-signal-cyan sm:mb-16 sm:break-normal"
          >
            {profile.email}
          </a>
        </Reveal>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Reveal>
          <SpotlightCard blueprint={{ label: "<ContactDock />", note: "mailto · tel · https" }}>
            <ul className="divide-y divide-line">
              <Row
                icon={<Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
                label="Email"
                value={profile.email}
                href={`mailto:${profile.email}`}
                onCopy={() => void copy(profile.email, "Email")}
              />
              <Row
                icon={<Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
                label="Phone"
                value={profile.phone}
                href={profile.phoneHref}
                onCopy={() => void copy(profile.phone, "Phone number")}
              />
              {profile.socials.map((s) => {
                const Icon = brandIcon[s.id];
                return (
                  <Row
                    key={s.id}
                    icon={<Icon size={16} />}
                    label={s.label}
                    value={s.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
                    href={s.url}
                    external
                  />
                );
              })}
              {profile.resumeUrl && (
                <Row
                  icon={<FileDown className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
                  label="Resume"
                  value="resume.pdf"
                  href={profile.resumeUrl}
                  external
                />
              )}
            </ul>
          </SpotlightCard>
        </Reveal>
        {!plain && (
          <Reveal delay={0.08}>
            <Quarantine />
          </Reveal>
        )}
        </div>

        <footer className="mt-16 flex flex-col gap-4 border-t border-line pt-6 text-[12.5px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {profile.location}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-2 self-start font-mono text-[11px] transition-colors hover:text-fg-muted sm:self-auto"
          >
            Press
            <span className="flex items-center gap-1">
              <span className="kbd">{isMac ? "⌘" : "Ctrl"}</span>
              <span className="kbd">K</span>
            </span>
            anywhere
          </button>
        </footer>
      </div>
    </section>
  );
}
