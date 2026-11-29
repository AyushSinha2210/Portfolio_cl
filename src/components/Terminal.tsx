"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { TerminalSquare, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  anomalies,
  education,
  experience,
  navSections,
  profile,
  projects,
  skillGroups,
  type ProjectId,
} from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { ACHIEVEMENTS, TOTAL_XP, achievements, levelFor } from "@/lib/achievements";
import { ask } from "@/lib/agent";
import { audio } from "@/lib/audio";
import { CATEGORY_LABEL, sanitize } from "@/lib/sanitizer";
import { cn, scrollToSection } from "@/lib/utils";
import { VIBES, currentVibe, setVibe, type VibeId } from "@/lib/vibe";

/* ------------------------------------------------------------------ */

interface Line {
  id: number;
  node: ReactNode;
}

const PROMPT = "ayush@portfolio:~$";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROJECT_ALIASES: Record<string, ProjectId> = {
  daedalus: "daedalus",
  daedalusai: "daedalus",
  numgrad: "numgrad",
  logcleanse: "logcleanse",
  "log-cleanse": "logcleanse",
};
const SECTION_IDS = ["top", ...navSections.map((s) => s.id)];

const COMMANDS: Array<{ name: string; usage?: string; desc: string }> = [
  { name: "help", desc: "list commands" },
  { name: "whoami", desc: "who is this" },
  { name: "neofetch", desc: "system summary" },
  { name: "ls", usage: "[projects|sections|skills]", desc: "list things" },
  { name: "cat", usage: "<project>", desc: "print a project file" },
  { name: "open", usage: "<project>", desc: "open the engineering case study" },
  { name: "cd", usage: "<section>", desc: "jump to a section" },
  { name: "ask", usage: "<question>", desc: "local retrieval agent over this site" },
  { name: "sanitize", usage: "<text>", desc: "run LogCleanse rules on a payload" },
  { name: "grad", desc: "forward vs central difference sweep" },
  { name: "skills", usage: "[filter]", desc: "the toolbox" },
  { name: "experience", desc: "the logbook" },
  { name: "contact", desc: "how to reach me" },
  { name: "email", desc: "copy email to clipboard" },
  { name: "beat", usage: "[on|off]", desc: "128 BPM drum machine" },
  { name: "ambient", usage: "[on|off]", desc: "ambient drone" },
  { name: "vibe", usage: "[riso|midnight|synthwave|phosphor|ember]", desc: "change the whole mood" },
  { name: "radio", usage: "[on|off]", desc: "lofi.ayush.fm generative radio" },
  { name: "blueprint", desc: "toggle SYS_TELEMETRY" },
  { name: "plain", desc: "skip the show" },
  { name: "hunt", desc: "rogue packet status" },
  { name: "boot", desc: "replay the boot sequence" },
  { name: "achievements", desc: "your clearance and trophies" },
  { name: "play", usage: "firewall", desc: "jump into the arcade" },
  { name: "history", desc: "command history" },
  { name: "clear", desc: "clear the screen" },
  { name: "exit", desc: "close the terminal" },
];

const HIDDEN = ["sudo", "rm", "echo", "date", "hire", "uptime"];

/* ------------------------------------------------------------------ */

export function Terminal() {
  const app = useApp();
  const { terminalOpen, setTerminalOpen } = app;
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const history = useRef<string[]>([]);
  const histIdx = useRef(-1);
  const lineId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const greeted = useRef(false);

  const print = useCallback((node: ReactNode) => {
    setLines((l) => [...l, { id: ++lineId.current, node }]);
  }, []);

  const out = useCallback(
    (text: string, tone: "muted" | "fg" | "cyan" | "emerald" | "rose" | "amber" | "subtle" = "muted") => {
      const color = {
        muted: "text-fg-muted",
        fg: "text-fg",
        cyan: "text-signal-cyan",
        emerald: "text-signal-emerald",
        rose: "text-signal-rose",
        amber: "text-signal-amber",
        subtle: "text-fg-subtle",
      }[tone];
      print(<p className={cn("whitespace-pre-wrap break-words", color)}>{text}</p>);
    },
    [print],
  );

  useEffect(() => {
    if (terminalOpen) achievements.unlock("shell");
  }, [terminalOpen]);

  // Greeting on first open.
  useEffect(() => {
    if (!terminalOpen || greeted.current) return;
    greeted.current = true;
    out(`portfolio shell 1.0 · ${projects.length} systems mounted · type 'help'`, "subtle");
    out("try: ask how does daedalus survive a crash", "subtle");
  }, [terminalOpen, out]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    if (!busy && terminalOpen) inputRef.current?.focus();
  }, [lines, busy, terminalOpen]);

  /* ---------------- command implementations ---------------- */

  const run = async (raw: string) => {
    const trimmed = raw.trim();
    print(
      <p className="break-words">
        <span className="text-signal-emerald">{PROMPT}</span> <span className="text-fg">{trimmed}</span>
      </p>,
    );
    if (!trimmed) return;
    history.current.push(trimmed);
    histIdx.current = -1;

    const [cmd, ...rest] = trimmed.split(/\s+/);
    const arg = rest.join(" ");
    const lower = cmd.toLowerCase();

    switch (lower) {
      case "help":
        print(
          <div className="grid grid-cols-[minmax(0,auto)_1fr] gap-x-6 gap-y-0.5">
            {COMMANDS.map((c) => (
              <div key={c.name} className="contents">
                <span className="text-fg">
                  {c.name}
                  {c.usage && <span className="text-fg-subtle"> {c.usage}</span>}
                </span>
                <span className="text-fg-subtle">{c.desc}</span>
              </div>
            ))}
          </div>,
        );
        out("tab completes · up/down for history · ` or esc closes", "subtle");
        return;

      case "whoami":
        out(`${profile.name} · ${profile.role}`, "fg");
        out(profile.summary);
        return;

      case "neofetch": {
        const up = Math.round(performance.now() / 1000);
        const logo = ["    ___   _____", "   /   | / ___/", "  / /| | \\__ \\ ", " / ___ |___/ / ", "/_/  |_/____/  "];
        const info: Array<[string, string]> = [
          ["host", "portfolio · Next.js 16 · React 19"],
          ["role", "Backend · Distributed · Agentic AI"],
          ["edu", `${education.shortInstitution} · CSE (InfoSec) · ${education.period}`],
          ["cgpa", `${education.cgpa.value.toFixed(2)} / ${education.cgpa.scale}`],
          ["stack", "Python · Kafka · FastAPI · PostgreSQL · Docker"],
          ["leetcode", "350+ solved"],
          ["packets", `${app.caught.length}/${anomalies.length} quarantined`],
          ["uptime", `${Math.floor(up / 60)}m ${up % 60}s`],
        ];
        print(
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
            <pre className="leading-tight text-signal-cyan">{logo.join("\n")}</pre>
            <div>
              <p className="text-fg">
                ayush<span className="text-fg-subtle">@</span>portfolio
              </p>
              <p className="text-fg-subtle">-----------------</p>
              {info.map(([k, v]) => (
                <p key={k}>
                  <span className="text-signal-emerald">{k}</span>
                  <span className="text-fg-subtle">: </span>
                  <span className="text-fg-muted">{v}</span>
                </p>
              ))}
              <p className="mt-1 flex gap-1" aria-hidden>
                {["--c-cyan", "--c-emerald", "--c-amber", "--c-rose", "--c-muted", "--c-fg"].map((c) => (
                  <span key={c} className="h-3 w-5 rounded-sm" style={{ background: `rgb(var(${c}))` }} />
                ))}
              </p>
            </div>
          </div>,
        );
        return;
      }

      case "ls": {
        const what = arg.toLowerCase();
        if (!what) {
          out("projects/  sections/  skills/  contact.txt", "cyan");
          return;
        }
        if (what.startsWith("project")) {
          projects.forEach((p) => out(`${p.id.padEnd(12)} ${p.title}`));
          return;
        }
        if (what.startsWith("section")) {
          SECTION_IDS.forEach((s) => out(s));
          return;
        }
        if (what.startsWith("skill")) {
          skillGroups.forEach((g) => out(`${g.short.padEnd(6)} ${g.label} (${g.items.length})`));
          return;
        }
        out(`ls: ${arg}: no such directory`, "rose");
        return;
      }

      case "cat":
      case "open": {
        const id = PROJECT_ALIASES[arg.toLowerCase().replace(/\/$/, "")];
        if (!id) {
          out(`${lower}: ${arg || "missing operand"}: try ${projects.map((p) => p.id).join(", ")}`, "rose");
          return;
        }
        const p = projects.find((x) => x.id === id)!;
        if (lower === "open") {
          out(`opening ${p.name} case study…`, "cyan");
          await sleep(250);
          app.openProject(id);
          return;
        }
        out(`${p.name} · ${p.title}`, "fg");
        out(p.summary);
        p.highlights.forEach((h) => out(`  ${h.value.padEnd(8)} ${h.label}`, "emerald"));
        out(`  repo: github.com/${p.repoSlug}`, "subtle");
        return;
      }

      case "cd": {
        const target = arg === "~" || arg === "" || arg === "/" ? "top" : arg.toLowerCase().replace(/^\//, "");
        if (!SECTION_IDS.includes(target)) {
          out(`cd: ${arg}: no such section (try: ${SECTION_IDS.join(", ")})`, "rose");
          return;
        }
        setTerminalOpen(false);
        window.setTimeout(() => scrollToSection(target), 250);
        return;
      }

      case "ask": {
        if (!arg) {
          out("usage: ask <question>   e.g. ask what makes logcleanse fast", "amber");
          return;
        }
        setBusy(true);
        achievements.unlock("oracle");
        const trace = ask(arg);
        const step = async (agent: string, text: string) => {
          print(
            <motion.p initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="break-words">
              <span className="text-signal-cyan">[{agent}]</span> <span className="text-fg-subtle">{text}</span>
            </motion.p>,
          );
          await sleep(380);
        };
        await step("planner", `intent: lookup · terms: ${trace.terms.join(", ") || "(none)"}`);
        if (trace.expanded.length) await step("planner", `expanded: ${trace.expanded.slice(0, 6).join(", ")}`);
        await step(
          "retriever",
          `bm25 over ${trace.scanned} passages · top: ${
            trace.hits.map((h) => `${h.passage.id} (${h.score.toFixed(2)})`).join(", ") || "none"
          }`,
        );
        await step("writer", `grounding answer in ${Math.min(2, trace.hits.length)} source(s)`);
        trace.answer.forEach((a) => out(a, "fg"));
        if (trace.hits.length) out(`sources: ${trace.hits.slice(0, 2).map((h) => h.passage.source).join(" · ")}`, "subtle");
        out("local retrieval · no LLM · nothing left your browser", "subtle");
        setBusy(false);
        return;
      }

      case "sanitize": {
        if (!arg) {
          out(`usage: sanitize <text>   e.g. sanitize id=1' OR '1'='1 --`, "amber");
          return;
        }
        const r = sanitize(arg);
        out(r.output, r.isThreat ? "rose" : r.blocked ? "amber" : "emerald");
        if (r.findings.length === 0) out("clean · 0 patterns matched", "emerald");
        r.findings.forEach((f) =>
          out(`  ${CATEGORY_LABEL[f.rule.category].padEnd(7)} ${f.rule.label}${f.count > 1 ? ` ×${f.count}` : ""}`, "subtle"),
        );
        out(`${r.blocked} hit(s) · ${r.elapsedMs.toFixed(3)} ms`, "subtle");
        return;
      }

      case "grad": {
        const f = (x: number) => Math.sin(x) * x * x;
        const fp = (x: number) => Math.cos(x) * x * x + 2 * x * Math.sin(x);
        const x0 = 1.3;
        out("f(x)=sin(x)·x²  x0=1.3", "subtle");
        out("h        forward      central", "fg");
        let best = { h: 0, e: Infinity };
        for (let k = 1; k <= 9; k++) {
          const h = 10 ** -k;
          const fe = Math.abs((f(x0 + h) - f(x0)) / h - fp(x0));
          const ce = Math.abs((f(x0 + h) - f(x0 - h)) / (2 * h) - fp(x0));
          if (ce < best.e) best = { h: k, e: ce };
          out(`1e-${k}     ${fe.toExponential(2).padEnd(12)} ${ce.toExponential(2)}`, ce < 1e-6 ? "emerald" : "muted");
        }
        out(`best central step: h=1e-${best.h} (error ${best.e.toExponential(2)})`, "cyan");
        return;
      }

      case "skills": {
        const q = arg.toLowerCase();
        skillGroups.forEach((g) => {
          const items = q ? g.items.filter((i) => i.toLowerCase().includes(q)) : g.items;
          if (items.length) out(`${g.label.padEnd(22)} ${items.join(", ")}`);
        });
        return;
      }

      case "experience":
        experience.forEach((e) => {
          out(`${e.title} · ${e.org}${e.period ? ` · ${e.period}` : ""}`, "fg");
          e.points.forEach((pt) => out(`  - ${pt}`));
        });
        return;

      case "contact":
        out(`email     ${profile.email}`, "fg");
        out(`phone     ${profile.phone}`);
        profile.socials.forEach((s) => out(`${s.label.toLowerCase().padEnd(9)} ${s.url}`));
        return;

      case "email":
      case "hire":
        await app.copy(profile.email, "Email");
        out(lower === "hire" ? `excellent decision. ${profile.email} copied.` : `${profile.email} copied`, "emerald");
        return;

      case "beat":
      case "ambient": {
        const snap = audio.getSnapshot();
        const current = lower === "beat" ? snap.beat : snap.ambient;
        const next = arg === "on" ? true : arg === "off" ? false : !current;
        if (lower === "beat") audio.setBeat(next);
        else audio.setAmbient(next);
        out(`${lower}: ${next ? "on" : "off"}`, next ? "cyan" : "subtle");
        return;
      }

      case "vibe": {
        const want = arg.toLowerCase() as VibeId;
        if (!want) {
          VIBES.filter((v) => !v.secret || achievements.getSnapshot().rootVibe).forEach((v) => out(`${v.id === currentVibe() ? "*" : " "} ${v.id.padEnd(10)} ${v.tagline}`, v.id === currentVibe() ? "cyan" : "muted"));
          return;
        }
        if (want === "root" && !achievements.getSnapshot().rootVibe) {
          out("vibe: root: permission denied (clearance too low)", "rose");
          return;
        }
        if (!VIBES.some((v) => v.id === want)) {
          out(`vibe: unknown '${arg}' (try: ${VIBES.map((v) => v.id).join(", ")})`, "rose");
          return;
        }
        setVibe(want);
        out(`vibe → ${want}`, "cyan");
        return;
      }

      case "radio": {
        const on = arg === "on" ? true : arg === "off" ? false : !audio.getSnapshot().radio;
        audio.setRadio(on);
        out(on ? "lofi.ayush.fm · on air · 76 bpm · generative, never repeats" : "radio: off", on ? "cyan" : "subtle");
        return;
      }

      case "blueprint":
        app.toggleBlueprint();
        out(`SYS_TELEMETRY ${app.blueprint ? "off" : "on"}`, "cyan");
        return;

      case "plain":
        app.setPlain(!app.plain);
        out(app.plain ? "the show is back" : "skipping the show", "cyan");
        return;

      case "hunt": {
        const left = anomalies.filter((a) => !app.caught.includes(a.id));
        out(`${app.caught.length}/${anomalies.length} rogue packets quarantined`, left.length ? "amber" : "emerald");
        if (left[0]) out(`next one is loose in #${left[0].section}`, "subtle");
        return;
      }

      case "boot":
        setTerminalOpen(false);
        window.setTimeout(app.replayBoot, 200);
        return;

      case "achievements":
      case "trophies": {
        const s = achievements.getSnapshot();
        const xp = achievements.xp(s);
        const lvl = levelFor(xp);
        out(`clearance ${lvl.name} · ${xp}/${TOTAL_XP} xp · ${Object.keys(s.unlocked).length}/${ACHIEVEMENTS.length} unlocked`, "cyan");
        ACHIEVEMENTS.forEach((a) => {
          const got = Boolean(s.unlocked[a.id]);
          if (a.secret && !got) out(`  [ ] classified`, "subtle");
          else out(`  [${got ? "x" : " "}] ${a.title.padEnd(20)} ${got ? a.desc : a.hint}`, got ? "emerald" : "muted");
        });
        return;
      }

      case "play":
        setTerminalOpen(false);
        window.setTimeout(() => scrollToSection("arcade"), 250);
        return;

      case "history":
        history.current.forEach((h, i) => out(`${String(i + 1).padStart(4)}  ${h}`));
        return;

      case "clear":
        setLines([]);
        return;

      case "exit":
        setTerminalOpen(false);
        return;

      case "echo":
        out(arg);
        return;

      case "date":
        out(new Date().toString());
        return;

      case "uptime": {
        const s = Math.round(performance.now() / 1000);
        out(`up ${Math.floor(s / 60)} min ${s % 60} s · load average: curiosity`);
        return;
      }

      case "sudo":
        achievements.unlock("sudo");
        out(`${profile.name.split(" ")[0].toLowerCase()} is not in the sudoers file. This incident will be reported.`, "rose");
        out("(hint: try 'hire')", "subtle");
        return;

      case "rm":
        out("rm: refusing. LogCleanse flagged this as a destructive command.", "rose");
        return;

      default:
        out(`command not found: ${cmd} · type 'help'`, "rose");
    }
  };

  /* ---------------- input handling ---------------- */

  const complete = () => {
    const parts = input.split(" ");
    const names = [...COMMANDS.map((c) => c.name), ...HIDDEN];
    if (parts.length === 1) {
      const matches = names.filter((n) => n.startsWith(parts[0].toLowerCase()));
      if (matches.length === 1) setInput(`${matches[0]} `);
      else if (matches.length > 1) out(matches.join("  "), "subtle");
      return;
    }
    const cmd = parts[0].toLowerCase();
    const partial = parts.slice(1).join(" ").toLowerCase();
    const pool =
      cmd === "cat" || cmd === "open"
        ? projects.map((p) => p.id)
        : cmd === "cd"
          ? SECTION_IDS
          : cmd === "ls"
            ? ["projects", "sections", "skills"]
            : cmd === "vibe"
              ? VIBES.map((v) => v.id)
              : cmd === "beat" || cmd === "ambient" || cmd === "radio"
              ? ["on", "off"]
              : [];
    const matches = pool.filter((x) => x.startsWith(partial));
    if (matches.length === 1) setInput(`${cmd} ${matches[0]}`);
    else if (matches.length > 1) out(matches.join("  "), "subtle");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (busy) return;
      const value = input;
      setInput("");
      void run(value);
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const h = history.current;
      if (!h.length) return;
      histIdx.current = histIdx.current < 0 ? h.length - 1 : Math.max(0, histIdx.current - 1);
      setInput(h[histIdx.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const h = history.current;
      if (histIdx.current < 0) return;
      histIdx.current += 1;
      if (histIdx.current >= h.length) {
        histIdx.current = -1;
        setInput("");
      } else setInput(h[histIdx.current]);
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <Dialog.Root open={terminalOpen} onOpenChange={setTerminalOpen}>
      <AnimatePresence>
        {terminalOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[85] bg-black/40 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                inputRef.current?.focus();
              }}
            >
              <motion.div
                className="fixed inset-x-0 top-0 z-[90] mx-auto flex h-[min(64vh,560px)] w-full max-w-[980px] flex-col overflow-hidden border-x border-b border-line-strong bg-canvas/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:rounded-b-2xl"
                initial={{ y: "-102%" }}
                animate={{ y: 0 }}
                exit={{ y: "-102%" }}
                transition={{ type: "spring", stiffness: 380, damping: 36 }}
                onClick={() => inputRef.current?.focus()}
              >
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <Dialog.Title className="flex items-center gap-2 font-mono text-[11px] text-fg-subtle">
                    <TerminalSquare className="h-3.5 w-3.5 text-signal-emerald" strokeWidth={1.5} aria-hidden />
                    ayush@portfolio · zsh-ish
                  </Dialog.Title>
                  <Dialog.Description className="sr-only">
                    Interactive shell. Type help for commands. Press Escape to close.
                  </Dialog.Description>
                  <div className="flex items-center gap-2">
                    <span className="hidden font-mono text-[10.5px] text-fg-subtle sm:inline">
                      <span className="kbd">`</span> or <span className="kbd">esc</span>
                    </span>
                    <Dialog.Close
                      aria-label="Close terminal"
                      className="grid h-7 w-7 place-items-center rounded-md text-fg-muted hover:bg-fg/[0.06] hover:text-fg"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Dialog.Close>
                  </div>
                </div>

                <div
                  ref={scrollRef}
                  className="thin-scroll flex-1 overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-[1.7]"
                  aria-live="polite"
                >
                  {lines.map((l) => (
                    <div key={l.id}>{l.node}</div>
                  ))}
                  <label className="flex items-center gap-2">
                    <span className="shrink-0 text-signal-emerald">{PROMPT}</span>
                    <input
                      ref={inputRef}
                      data-terminal-input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={onKeyDown}
                      disabled={busy}
                      spellCheck={false}
                      autoCapitalize="off"
                      autoComplete="off"
                      aria-label="Terminal command"
                      className="min-w-0 flex-1 bg-transparent text-fg caret-signal-cyan outline-none disabled:opacity-50"
                    />
                  </label>
                  {busy && <p className="animate-pulse text-fg-subtle">agents working…</p>}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
