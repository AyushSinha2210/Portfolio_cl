"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Check, ShieldAlert, X } from "lucide-react";
import { anomalies, profile, type ProjectId } from "@/data/portfolio";
import { achievements } from "@/lib/achievements";
import { audio } from "@/lib/audio";
import { copyText } from "@/lib/utils";

interface Toast {
  id: number;
  message: string;
  tone: "success" | "error" | "alert";
}

interface AppState {
  blueprint: boolean;
  setBlueprint: (next: boolean) => void;
  toggleBlueprint: () => void;
  /** "Skip the show": text-only view with no motion, canvas, audio or game. */
  plain: boolean;
  setPlain: (next: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (next: boolean) => void;
  terminalOpen: boolean;
  setTerminalOpen: (next: boolean) => void;
  trophyOpen: boolean;
  setTrophyOpen: (next: boolean) => void;
  activeProject: ProjectId | null;
  openProject: (id: ProjectId) => void;
  closeProject: () => void;
  notify: (message: string, tone?: Toast["tone"]) => void;
  copy: (value: string, label: string) => Promise<void>;
  /** Rogue-packet hunt. */
  caught: string[];
  catchAnomaly: (id: string) => void;
  resetHunt: () => void;
  replayBoot: () => void;
  bootKey: number;
  mountedAt: number;
}

const AppContext = createContext<AppState | null>(null);

const KEYS = { blueprint: "as.blueprint", plain: "as.plain", caught: "as.caught" } as const;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage unavailable: preference simply isn't remembered
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [blueprint, setBlueprintState] = useState(false);
  const [plain, setPlainState] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [activeProject, setActiveProject] = useState<ProjectId | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [caught, setCaught] = useState<string[]>([]);
  const [bootKey, setBootKey] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const toastId = useRef(0);
  const [mountedAt, setMountedAt] = useState(0);

  // Restore per-viewer preferences.
  useEffect(() => {
    setMountedAt(Math.round(performance.now()));
    if (read(KEYS.blueprint) === "on") setBlueprintState(true);
    if (read(KEYS.plain) === "on") setPlainState(true);
    try {
      const saved = JSON.parse(read(KEYS.caught) ?? "[]");
      if (Array.isArray(saved)) setCaught(saved.filter((id) => anomalies.some((a) => a.id === id)));
    } catch {
      // ignore malformed value
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.blueprint = blueprint ? "on" : "off";
    if (hydrated) write(KEYS.blueprint, blueprint ? "on" : "off");
  }, [blueprint, hydrated]);

  useEffect(() => {
    document.documentElement.dataset.plain = plain ? "on" : "off";
    if (hydrated) write(KEYS.plain, plain ? "on" : "off");
    if (plain) audio.stopAll();
  }, [plain, hydrated]);

  useEffect(() => {
    if (hydrated) write(KEYS.caught, JSON.stringify(caught));
  }, [caught, hydrated]);

  // Global shortcut: Cmd+K / Ctrl+K toggles the palette.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      // Backtick drops the terminal down (Quake-style), unless typing elsewhere.
      if (event.key === "`" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const el = event.target as HTMLElement | null;
        const editable = el?.closest("input, textarea, [contenteditable='true']");
        if (editable && !editable.hasAttribute("data-terminal-input")) return;
        event.preventDefault();
        setTerminalOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const notify = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = ++toastId.current;
    setToasts((list) => [...list.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const copy = useCallback(
    async (value: string, label: string) => {
      const ok = await copyText(value);
      if (ok && value === profile.email) achievements.unlock("handshake");
      notify(ok ? `${label} copied to clipboard` : `Could not copy ${label.toLowerCase()}`, ok ? "success" : "error");
    },
    [notify],
  );

  const catchAnomaly = useCallback(
    (id: string) => {
      if (caught.includes(id)) return;
      const next = [...caught, id];
      const left = anomalies.length - next.length;
      setCaught(next);
      achievements.unlock("first-blood");
      next.forEach((a) => achievements.track("packets", a));
      notify(
        left === 0
          ? `All ${anomalies.length} anomalies quarantined. Network clean.`
          : `Anomaly quarantined · ${next.length}/${anomalies.length} · ${left} still loose`,
        "alert",
      );
    },
    [caught, notify],
  );

  const value = useMemo<AppState>(
    () => ({
      blueprint,
      setBlueprint: setBlueprintState,
      toggleBlueprint: () => setBlueprintState((b) => !b),
      plain,
      setPlain: setPlainState,
      paletteOpen,
      setPaletteOpen,
      terminalOpen,
      setTerminalOpen,
      trophyOpen,
      setTrophyOpen,
      activeProject,
      openProject: (id) => {
        setPaletteOpen(false);
        setTerminalOpen(false);
        setTrophyOpen(false);
        setActiveProject(id);
        achievements.unlock("case-opened");
        achievements.track("cases", id);
      },
      closeProject: () => setActiveProject(null),
      notify,
      copy,
      caught,
      catchAnomaly,
      resetHunt: () => setCaught([]),
      replayBoot: () => {
        setPlainState(false);
        setBootKey((k) => k + 1);
      },
      bootKey,
      mountedAt,
    }),
    [blueprint, plain, paletteOpen, terminalOpen, trophyOpen, activeProject, notify, copy, caught, catchAnomaly, bootKey, mountedAt],
  );

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {children}
        <div
          aria-live="polite"
          aria-atomic="false"
          className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4"
        >
          <AnimatePresence initial={false}>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                role="status"
                className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface-raised/95 px-3 py-2 text-[13px] text-fg shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur"
              >
                {toast.tone === "success" && (
                  <Check className="h-3.5 w-3.5 text-signal-emerald" strokeWidth={2} aria-hidden />
                )}
                {toast.tone === "error" && <X className="h-3.5 w-3.5 text-signal-rose" strokeWidth={2} aria-hidden />}
                {toast.tone === "alert" && (
                  <ShieldAlert className="h-3.5 w-3.5 text-signal-rose" strokeWidth={1.75} aria-hidden />
                )}
                {toast.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
