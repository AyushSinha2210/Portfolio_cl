"use client";

/**
 * Achievement engine. Every achievement rewards exploring the actual work
 * (case studies, live demos, the shell), so progression pulls visitors deeper
 * into the portfolio. State is per-viewer, kept in localStorage.
 */

import { useSyncExternalStore } from "react";

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  hint: string;
  xp: number;
  secret?: boolean;
  /** Counter key + target for multi-step achievements. */
  counter?: { key: string; target: number };
  /** Where "take me there" goes: a section id or an action. */
  goto?: string;
  action?: "terminal" | "vibe" | "radio";
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-contact", title: "First contact", desc: "Scrolled past the hero.", hint: "Just start scrolling.", xp: 25, goto: "work" },
  { id: "film", title: "Director's cut", desc: "Watched the particle film to its final frame.", hint: "Scroll through the whole particle sequence.", xp: 75, goto: "story" },
  { id: "case-opened", title: "Case opened", desc: "Opened an engineering case study.", hint: "Every project has a drawer.", xp: 50, goto: "work" },
  { id: "full-audit", title: "Full audit", desc: "Read all three case studies.", hint: "Three projects, three drawers.", xp: 150, counter: { key: "cases", target: 3 }, goto: "work" },
  { id: "pipeline", title: "Pipeline inspector", desc: "Pinned a stage of the DaedalusAI agent DAG.", hint: "Click a node in the agent DAG.", xp: 50, goto: "work" },
  { id: "precision", title: "Machine epsilon", desc: "Found the step size with the smallest central-difference error.", hint: "Drag h in NumGrad until the error bottoms out.", xp: 100, goto: "work" },
  { id: "red-team", title: "Red team", desc: "Fired every attack sample at the LogCleanse console.", hint: "Try all four attack samples in the sanitizer.", xp: 100, counter: { key: "payloads", target: 4 }, goto: "work" },
  { id: "zero-day", title: "Zero-day", desc: "Wrote your own payload and the sanitizer still caught it.", hint: "Type your own attack into the LogCleanse console.", xp: 125, goto: "work" },
  { id: "toolbox", title: "Inventory check", desc: "Inspected five tools that ship in production.", hint: "Hover the highlighted tools in the toolbox.", xp: 50, counter: { key: "tools", target: 5 }, goto: "stack" },
  { id: "shell", title: "Shell access", desc: "Opened the terminal.", hint: "There is a key just above Tab.", xp: 50, action: "terminal" },
  { id: "oracle", title: "Oracle", desc: "Asked the retrieval agent a question.", hint: "In the shell: ask <anything>.", xp: 75, action: "terminal" },
  { id: "sudo", title: "Nice try", desc: "Attempted privilege escalation.", hint: "Shells have one famous privileged command.", xp: 50, secret: true, action: "terminal" },
  { id: "first-blood", title: "First catch", desc: "Quarantined a rogue packet.", hint: "Something red is blinking on this page.", xp: 50, goto: "top" },
  { id: "exterminator", title: "Exterminator", desc: "Quarantined all five rogue packets.", hint: "Five are hiding across the sections.", xp: 200, counter: { key: "packets", target: 5 } },
  { id: "vibe-check", title: "Vibe check", desc: "Tried all four vibes.", hint: "Open the vibe picker in the dock.", xp: 75, counter: { key: "vibes", target: 4 }, action: "vibe" },
  { id: "on-air", title: "On air", desc: "Listened to lofi.ayush.fm for a full minute.", hint: "Put the radio on and stay a while.", xp: 100, action: "radio" },
  { id: "producer", title: "Producer", desc: "Programmed your own beat while it played.", hint: "Edit the After Hours sequencer while it plays.", xp: 100, goto: "afterhours" },
  { id: "blueprint", title: "X-ray vision", desc: "Turned on SYS_TELEMETRY.", hint: "Look for [ ] SYS_TELEMETRY.", xp: 25 },
  { id: "fw-1k", title: "Script kiddie", desc: "Scored 1,000 in Firewall.", hint: "Play a shift in the arcade.", xp: 50, goto: "arcade" },
  { id: "fw-5k", title: "SOC analyst", desc: "Scored 5,000 in Firewall.", hint: "Keep your combo alive in Firewall.", xp: 150, goto: "arcade" },
  { id: "fw-12k", title: "Threat hunter", desc: "Scored 12,000 in Firewall.", hint: "Survive the late waves in Firewall.", xp: 300, goto: "arcade" },
  { id: "fw-streak", title: "Perfect shift", desc: "Blocked 25 attacks in a row without a mistake.", hint: "No false positives, no breaches.", xp: 150, goto: "arcade" },
  { id: "handshake", title: "Handshake", desc: "Copied Ayush's email.", hint: "The contact section has a copy button.", xp: 100, goto: "contact" },
  { id: "konami", title: "Old school", desc: "Entered the code. The Root vibe is yours.", hint: "A very old cheat code.", xp: 150, secret: true },
  { id: "night-owl", title: "Night owl", desc: "Visited between midnight and 5am.", hint: "Some systems are best inspected at night.", xp: 50, secret: true },
  { id: "persistence", title: "Persistence", desc: "Clicked the logo five times.", hint: "Some logos are clickier than others.", xp: 25, secret: true },
  { id: "regular", title: "Regular", desc: "Came back for a third visit.", hint: "Come back sometime.", xp: 75 },
];

export const LEVELS = [
  { name: "GUEST", min: 0 },
  { name: "INTERN", min: 150 },
  { name: "ENGINEER", min: 450 },
  { name: "SENIOR", min: 900 },
  { name: "ARCHITECT", min: 1500 },
  { name: "ROOT", min: 2100 },
] as const;

export const TOTAL_XP = ACHIEVEMENTS.reduce((s, a) => s + a.xp, 0);

export function levelFor(xp: number) {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.min) index = i;
  });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const progress = next ? (xp - current.min) / (next.min - current.min) : 1;
  return { index, name: current.name, next, progress };
}

/* ------------------------------------------------------------------ */

export interface AchState {
  unlocked: Record<string, number>;
  counters: Record<string, string[]>;
  visits: number;
  lastVisit: number;
  rootVibe: boolean;
  fwBest: number;
  fwDaily: Record<string, number>;
  /** Most recent unlocks, for toasts. */
  recent: Array<{ id: string; at: number; levelUp?: string }>;
  version: number;
}

const KEY = "as.achievements";

const empty = (): AchState => ({
  unlocked: {},
  counters: {},
  visits: 0,
  lastVisit: 0,
  rootVibe: false,
  fwBest: 0,
  fwDaily: {},
  recent: [],
  version: 0,
});

class AchievementStore {
  private state: AchState = empty();
  private loaded = false;
  private listeners = new Set<() => void>();

  private load() {
    if (this.loaded || typeof window === "undefined") return;
    this.loaded = true;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.state = { ...empty(), ...JSON.parse(raw), recent: [], version: 1 };
    } catch {
      // corrupted or unavailable storage: start fresh
    }
  }

  private save() {
    try {
      const { recent: _recent, version: _version, ...persist } = this.state;
      localStorage.setItem(KEY, JSON.stringify(persist));
    } catch {
      // ignore
    }
  }

  private set(patch: Partial<AchState>) {
    this.state = { ...this.state, ...patch, version: this.state.version + 1 };
    this.save();
    this.listeners.forEach((fn) => fn());
  }

  subscribe = (fn: () => void) => {
    this.load();
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => {
    this.load();
    return this.state;
  };

  xp(state = this.state) {
    return ACHIEVEMENTS.reduce((s, a) => s + (state.unlocked[a.id] ? a.xp : 0), 0);
  }

  has(id: string) {
    this.load();
    return Boolean(this.state.unlocked[id]);
  }

  unlock(id: string) {
    this.load();
    if (this.state.unlocked[id] || !ACHIEVEMENTS.some((a) => a.id === id)) return;
    const before = levelFor(this.xp());
    const unlocked = { ...this.state.unlocked, [id]: Date.now() };
    const after = levelFor(this.xp({ ...this.state, unlocked }));
    const levelUp = after.index > before.index ? after.name : undefined;
    this.set({
      unlocked,
      rootVibe: this.state.rootVibe || after.name === "ROOT" || id === "konami",
      recent: [...this.state.recent, { id, at: Date.now(), levelUp }],
    });
  }

  /** Adds a unique value to a counter; unlocks the linked achievement at its target. */
  track(key: string, value: string) {
    this.load();
    const list = this.state.counters[key] ?? [];
    if (list.includes(value)) return;
    const next = [...list, value];
    this.set({ counters: { ...this.state.counters, [key]: next } });
    const def = ACHIEVEMENTS.find((a) => a.counter?.key === key);
    if (def && next.length >= def.counter!.target) this.unlock(def.id);
  }

  dismiss(at: number) {
    this.set({ recent: this.state.recent.filter((r) => r.at !== at) });
  }

  recordVisit() {
    this.load();
    const now = Date.now();
    // A "visit" is separated from the last one by 30+ minutes.
    if (now - this.state.lastVisit < 30 * 60 * 1000) {
      this.set({ lastVisit: now });
      return false;
    }
    this.set({ visits: this.state.visits + 1, lastVisit: now });
    if (this.state.visits >= 3) this.unlock("regular");
    return this.state.visits > 1;
  }

  recordFirewall(score: number, dailyKey?: string) {
    this.load();
    const patch: Partial<AchState> = { fwBest: Math.max(this.state.fwBest, score) };
    if (dailyKey) patch.fwDaily = { ...this.state.fwDaily, [dailyKey]: Math.max(this.state.fwDaily[dailyKey] ?? 0, score) };
    this.set(patch);
    if (score >= 1000) this.unlock("fw-1k");
    if (score >= 5000) this.unlock("fw-5k");
    if (score >= 12000) this.unlock("fw-12k");
  }

  unlockRootVibe() {
    if (!this.state.rootVibe) this.set({ rootVibe: true });
  }

  reset() {
    this.set({ ...empty(), visits: this.state.visits, lastVisit: this.state.lastVisit, version: this.state.version + 1 });
  }
}

export const achievements = new AchievementStore();

const server = empty();
export function useAchievements(): AchState {
  return useSyncExternalStore(achievements.subscribe, achievements.getSnapshot, () => server);
}

/** Next locked, non-secret achievement: the "what to do next" nudge. */
export function nextUp(state: AchState): AchievementDef | null {
  return ACHIEVEMENTS.find((a) => !a.secret && !state.unlocked[a.id]) ?? null;
}
