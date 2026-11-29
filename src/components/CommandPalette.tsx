"use client";

import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowUpRight,
  AtSign,
  Briefcase,
  CornerDownLeft,
  Disc3,
  FileCode2,
  FileText,
  Home,
  Layers,
  Mail,
  Music,
  Palette,
  Phone,
  Power,
  ScanLine,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  Sparkles,
  TerminalSquare,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { navSections, profile, projects } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { brandIcon } from "@/components/ui/BrandIcons";
import { audio, useAudio } from "@/lib/audio";
import { VIBES, setVibe } from "@/lib/vibe";
import { useAchievements } from "@/lib/achievements";
import { scrollToSection } from "@/lib/utils";

const sectionIcon: Record<string, LucideIcon> = {
  top: Home,
  work: Briefcase,
  stack: Layers,
  experience: FileCode2,
  arcade: ShieldCheck,
  afterhours: Disc3,
  contact: Send,
};

function Item({
  value,
  keywords,
  icon: Icon,
  children,
  hint,
  onSelect,
}: {
  value: string;
  keywords?: string[];
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  children: ReactNode;
  hint?: ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item value={value} keywords={keywords} onSelect={onSelect}>
      <Icon className="h-4 w-4 shrink-0 text-fg-subtle" strokeWidth={1.5} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="cmdk-hint shrink-0 font-mono text-[11px] text-fg-subtle opacity-70">{hint}</span>}
    </Command.Item>
  );
}

/** Predictable ranking: exact substring hits first, then all-words matches. */
function paletteFilter(value: string, search: string, keywords?: string[]): number {
  const query = search.trim().toLowerCase();
  if (!query) return 1;
  const label = value.toLowerCase();
  const hay = [label, ...(keywords ?? [])].join(" ").toLowerCase();
  if ((keywords ?? []).some((k) => k.toLowerCase().startsWith(query))) return 1;
  if (hay.includes(query)) return 0.8;
  const words = query.split(/\s+/);
  return words.every((w) => hay.includes(w)) ? 0.5 : 0;
}

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    openProject,
    toggleBlueprint,
    blueprint,
    copy,
    plain,
    setPlain,
    replayBoot,
    caught,
    resetHunt,
    setTerminalOpen,
    setTrophyOpen,
  } = useApp();
  const { ambient, beat, radio } = useAudio();
  const { rootVibe } = useAchievements();

  const run = (action: () => void) => {
    setPaletteOpen(false);
    // Let the dialog release focus and scroll lock before acting.
    window.requestAnimationFrame(action);
  };

  return (
    <Command.Dialog
      open={paletteOpen}
      onOpenChange={setPaletteOpen}
      label="Command palette"
      loop
      filter={paletteFilter}
    >
      <Dialog.Title className="sr-only">Command palette</Dialog.Title>
      <Dialog.Description className="sr-only">
        Search sections, open project case studies, copy contact details or toggle Blueprint mode. Use the arrow keys
        to move and Enter to run.
      </Dialog.Description>

      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle"
          strokeWidth={1.5}
        />
        <Command.Input placeholder="Type a command or search…" />
      </div>

      <Command.List className="thin-scroll">
        <Command.Empty>No results.</Command.Empty>

        <Command.Group heading="Navigate">
          <Item value="nav-top" keywords={["home", "hero", "top"]} icon={Home} onSelect={() => run(() => scrollToSection("top"))}>
            Overview
          </Item>
          <Item
            value="nav-story"
            keywords={["story", "film", "particles", "webgl", "show"]}
            icon={Sparkles}
            onSelect={() => run(() => scrollToSection("story"))}
          >
            Watch the particle film
          </Item>
          {navSections.map((s) => (
            <Item
              key={s.id}
              value={`nav-${s.id}`}
              keywords={[s.label, "go", "section", "jump"]}
              icon={sectionIcon[s.id] ?? ArrowRight}
              hint={s.index}
              onSelect={() => run(() => scrollToSection(s.id))}
            >
              Go to {s.label}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Case studies">
          {projects.map((p) => (
            <Item
              key={p.id}
              value={`case-${p.id}`}
              keywords={[p.name, p.title, ...p.stack, "project", "case study"]}
              icon={FileCode2}
              hint="Drawer"
              onSelect={() => run(() => openProject(p.id))}
            >
              {p.name} <span className="text-fg-subtle">· {p.title}</span>
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Vibe">
          {VIBES.filter((v) => !v.secret || rootVibe).map((v) => (
            <Item
              key={v.id}
              value={`vibe-${v.id}`}
              keywords={["vibe", "theme", "mood", "color", v.name, v.tagline]}
              icon={Palette}
              hint={
                <span className="flex gap-0.5">
                  {v.swatch.slice(1).map((c) => (
                    <span key={c} className="h-2 w-3 rounded-sm" style={{ background: c }} />
                  ))}
                </span>
              }
              onSelect={() => run(() => setVibe(v.id))}
            >
              Vibe: {v.name} <span className="text-fg-subtle">· {v.tagline}</span>
            </Item>
          ))}
          <Item
            value="toggle-radio"
            keywords={["radio", "lofi", "music", "chill", "play", "song"]}
            icon={Disc3}
            hint={radio ? "ON AIR" : "OFF"}
            onSelect={() => run(() => audio.setRadio(!radio))}
          >
            {radio ? "Stop lofi.ayush.fm" : "Play lofi.ayush.fm (generative radio)"}
          </Item>
        </Command.Group>

        <Command.Group heading="Play">
          <Item
            value="open-trophies"
            keywords={["achievements", "trophies", "level", "clearance", "xp", "progress"]}
            icon={Trophy}
            onSelect={() => run(() => setTrophyOpen(true))}
          >
            Achievements &amp; clearance level
          </Item>
          <Item
            value="play-firewall"
            keywords={["firewall", "game", "arcade", "play", "score"]}
            icon={ShieldCheck}
            onSelect={() => run(() => scrollToSection("arcade"))}
          >
            Play FIREWALL
          </Item>
        </Command.Group>

        <Command.Group heading="Actions">
          <Item
            value="toggle-blueprint"
            keywords={["blueprint", "telemetry", "sys", "grid", "debug", "annotations"]}
            icon={ScanLine}
            hint={blueprint ? "ON" : "OFF"}
            onSelect={() => run(toggleBlueprint)}
          >
            Toggle Blueprint Mode
          </Item>
          <Item
            value="open-terminal"
            keywords={["terminal", "shell", "console", "cli", "ask", "agent", "command line"]}
            icon={TerminalSquare}
            hint="`"
            onSelect={() => run(() => setTerminalOpen(true))}
          >
            Open terminal
          </Item>
          <Item
            value="toggle-beat"
            keywords={["beat", "music", "drum", "audio", "sound", "128"]}
            icon={Music}
            hint={beat ? "ON" : "OFF"}
            onSelect={() => run(() => audio.setBeat(!beat))}
          >
            Toggle beat (128 BPM)
          </Item>
          <Item
            value="toggle-ambient"
            keywords={["ambient", "music", "drone", "audio", "sound"]}
            icon={Waves}
            hint={ambient ? "ON" : "OFF"}
            onSelect={() => run(() => audio.setAmbient(!ambient))}
          >
            Toggle ambient sound
          </Item>
          <Item
            value="toggle-plain"
            keywords={["plain", "skip", "show", "text", "simple", "reduced", "accessibility"]}
            icon={plain ? Sparkles : FileText}
            hint={plain ? "ON" : "OFF"}
            onSelect={() => run(() => setPlain(!plain))}
          >
            {plain ? "Show me the show" : "Skip the show (plain version)"}
          </Item>
          <Item
            value="replay-boot"
            keywords={["boot", "intro", "replay", "loader", "show"]}
            icon={Power}
            onSelect={() => run(replayBoot)}
          >
            Replay boot sequence
          </Item>
          <Item
            value="reset-hunt"
            keywords={["anomaly", "rogue", "packet", "hunt", "game", "quarantine", "reset"]}
            icon={ShieldAlert}
            hint={`${caught.length}/5`}
            onSelect={() => run(resetHunt)}
          >
            Release the rogue packets again
          </Item>
          <Item
            value="copy-email"
            keywords={["email", "mail", "contact", profile.email]}
            icon={Mail}
            hint={profile.email}
            onSelect={() => run(() => void copy(profile.email, "Email"))}
          >
            Copy email address
          </Item>
          <Item
            value="copy-phone"
            keywords={["phone", "call", "mobile", "contact"]}
            icon={Phone}
            hint={profile.phone}
            onSelect={() => run(() => void copy(profile.phone, "Phone number"))}
          >
            Copy phone number
          </Item>
          <Item
            value="compose-email"
            keywords={["email", "write", "compose", "mailto"]}
            icon={AtSign}
            onSelect={() => run(() => window.location.assign(`mailto:${profile.email}`))}
          >
            Compose email
          </Item>
        </Command.Group>

        <Command.Group heading="Links">
          {profile.socials.map((s) => (
            <Item
              key={s.id}
              value={`link-${s.id}`}
              keywords={[s.label, s.handle, "profile", "open"]}
              icon={brandIcon[s.id]}
              hint={<ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onSelect={() => run(() => window.open(s.url, "_blank", "noopener,noreferrer"))}
            >
              Open {s.label} <span className="text-fg-subtle">· {s.handle}</span>
            </Item>
          ))}
          {projects.map((p) => (
            <Item
              key={`repo-${p.id}`}
              value={`repo-${p.id}`}
              keywords={[p.name, "repo", "source", "code", "github"]}
              icon={brandIcon.github}
              hint={<ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onSelect={() => run(() => window.open(p.repoUrl, "_blank", "noopener,noreferrer"))}
            >
              {p.name} source <span className="text-fg-subtle">· {p.repoSlug}</span>
            </Item>
          ))}
        </Command.Group>
      </Command.List>

      <div className="flex items-center justify-between border-t border-line px-3 py-2 font-mono text-[10.5px] text-fg-subtle">
        <span className="flex items-center gap-1.5">
          <span className="kbd">↑</span>
          <span className="kbd">↓</span>
          navigate
          <span className="kbd ml-2">
            <CornerDownLeft className="h-2.5 w-2.5" strokeWidth={2} />
          </span>
          run
        </span>
        <span className="flex items-center gap-1.5">
          <span className="kbd">esc</span>
          close
        </span>
      </div>
    </Command.Dialog>
  );
}
