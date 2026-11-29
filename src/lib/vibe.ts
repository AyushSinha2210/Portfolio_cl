"use client";

/**
 * Vibe engine. A vibe is a full palette expressed as CSS variables on <html>.
 * Canvas/WebGL layers read the live palette via `getVibeColors()` and listen
 * for the `as:vibe` event, so the entire site repaints together.
 */

export type VibeId = "riso" | "midnight" | "synthwave" | "phosphor" | "ember" | "root";

export interface Vibe {
  id: VibeId;
  name: string;
  tagline: string;
  swatch: [string, string, string];
  /** Hidden until unlocked (Konami code or ROOT clearance). */
  secret?: boolean;
}

export const VIBES: Vibe[] = [
  { id: "riso", name: "Riso", tagline: "ink & pink · halftone print", swatch: ["#0E0E10", "#FF48B0", "#00A95C"] },
  { id: "midnight", name: "Midnight", tagline: "obsidian · cyan telemetry", swatch: ["#09090B", "#22D3EE", "#10B981"] },
  { id: "synthwave", name: "Synthwave", tagline: "neon pink · violet haze", swatch: ["#0C0614", "#FF4FD8", "#7DD3FC"] },
  { id: "phosphor", name: "Phosphor", tagline: "green CRT · scanlines", swatch: ["#030804", "#39FF88", "#BEFF3C"] },
  { id: "ember", name: "Ember", tagline: "warm amber · charcoal", swatch: ["#0C0907", "#FB923C", "#FDE047"] },
  { id: "root", name: "Root", tagline: "uid=0 · red alert", swatch: ["#0A0404", "#FF2E4C", "#FFB4B4"], secret: true },
];

export const VIBE_KEY = "as.vibe";

export type RGB = [number, number, number];

export interface VibeColors {
  canvas: RGB;
  fg: RGB;
  primary: RGB;
  secondary: RGB;
  rose: RGB;
  line: RGB;
}

function parse(value: string, fallback: RGB): RGB {
  const parts = value.trim().split(/\s+/).map(Number);
  return parts.length === 3 && parts.every((n) => Number.isFinite(n)) ? (parts as RGB) : fallback;
}

let cache: VibeColors | null = null;

export function getVibeColors(): VibeColors {
  if (cache) return cache;
  if (typeof window === "undefined") {
    return {
      canvas: [14, 14, 16],
      fg: [242, 238, 228],
      primary: [255, 72, 176],
      secondary: [0, 169, 92],
      rose: [255, 92, 92],
      line: [242, 238, 228],
    };
  }
  const cs = getComputedStyle(document.documentElement);
  cache = {
    canvas: parse(cs.getPropertyValue("--c-canvas"), [9, 9, 11]),
    fg: parse(cs.getPropertyValue("--c-fg"), [244, 244, 245]),
    primary: parse(cs.getPropertyValue("--c-cyan"), [34, 211, 238]),
    secondary: parse(cs.getPropertyValue("--c-emerald"), [16, 185, 129]),
    rose: parse(cs.getPropertyValue("--c-rose"), [244, 63, 94]),
    line: parse(cs.getPropertyValue("--c-line"), [255, 255, 255]),
  };
  return cache;
}

export const rgbStr = (c: RGB) => `${c[0]},${c[1]},${c[2]}`;

export function currentVibe(): VibeId {
  if (typeof document === "undefined") return "riso";
  const v = document.documentElement.dataset.vibe as VibeId | undefined;
  return v && VIBES.some((x) => x.id === v) ? v : "riso";
}

function commit(id: VibeId) {
  const root = document.documentElement;
  root.dataset.vibe = id;
  root.dataset.crt = id === "phosphor" && root.dataset.crtPref !== "off" ? "on" : "off";
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", VIBES.find((v) => v.id === id)!.swatch[0]);
  try {
    localStorage.setItem(VIBE_KEY, id);
  } catch {
    // preference simply isn't remembered
  }
  cache = null;
  window.dispatchEvent(new CustomEvent("as:vibe", { detail: id }));
}

/**
 * Switch vibe. Where the View Transitions API exists, the new palette is
 * revealed as a circle expanding from `origin` (usually the click point).
 */
export function setVibe(id: VibeId, origin?: { x: number; y: number }) {
  if (typeof document === "undefined" || id === currentVibe()) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (!doc.startViewTransition || reduce) {
    const root = document.documentElement;
    if (!reduce) root.classList.add("vibe-fade");
    commit(id);
    window.setTimeout(() => root.classList.remove("vibe-fade"), 600);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = doc.startViewTransition(() => commit(id));
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(0.76, 0, 0.24, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => undefined);
}

/** Subscribe to vibe changes. */
export function onVibe(fn: (id: VibeId) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<VibeId>).detail);
  window.addEventListener("as:vibe", handler);
  return () => window.removeEventListener("as:vibe", handler);
}
