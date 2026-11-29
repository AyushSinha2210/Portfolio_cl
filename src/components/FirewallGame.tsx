"use client";

import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { CalendarDays, Heart, Play, RotateCcw, Share2, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { achievements, useAchievements } from "@/lib/achievements";
import { audio } from "@/lib/audio";
import { CATEGORY_LABEL, sanitize } from "@/lib/sanitizer";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Traffic generator: truth comes from the real LogCleanse rule set    */
/* ------------------------------------------------------------------ */

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: Rng, xs: T[]) => xs[Math.floor(r() * xs.length)];
const num = (r: Rng, max = 999) => 1 + Math.floor(r() * max);
const hex = (r: Rng, n: number) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(r() * 16)]).join("");
const up = (r: Rng, n: number) => Array.from({ length: n }, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[Math.floor(r() * 32)]).join("");

const BENIGN: Array<(r: Rng) => string> = [
  (r) => `GET /api/v1/orders/${num(r)} 200 ${num(r, 90)}ms`,
  (r) => `POST /auth/login 302 user=${pick(r, ["ayush", "priya", "rahul", "meera", "dev"])}`,
  (r) => `GET /static/app.${hex(r, 8)}.js 304`,
  (r) => `GET /health 200 ${num(r, 9)}ms`,
  (r) => `PUT /api/profile/${num(r)} 204`,
  (r) => `GET /search?q=${pick(r, ["kafka", "numpy", "fastapi", "docker", "postgres", "redis"])} 200`,
  (r) => `GET /feed?page=${num(r, 40)}&limit=20 200`,
  (r) => `POST /api/events 201 topic=daedalus.plans`,
  (r) => `GET /img/avatar_${num(r)}.png 200`,
  (r) => `GET /api/metrics?window=${num(r, 60)}m 200`,
];

const MALICIOUS: Array<(r: Rng) => string> = [
  (r) => `GET /items?id=${num(r)}' OR '1'='1`,
  (r) => `GET /product?id=${num(r)} UNION SELECT password FROM users`,
  (r) => `POST /query q=${num(r)}; DROP TABLE users`,
  (r) => `GET /search?q=<script>alert(${num(r)})</script>`,
  (r) => `GET /img?src=x onerror=alert(${num(r)})`,
  (r) => `GET /redirect?next=javascript:steal()`,
  (r) => `GET /p?id=${num(r)} AND SLEEP(5)`,
  (r) => `GET /api/me Authorization: Bearer eyJ${hex(r, 10)}.${hex(r, 14)}.${hex(r, 10)}`,
  (r) => `POST /login user=guest\nINFO auth ok user=admin`,
  (r) => `GET /frame?u=<iframe src=//evil.example>`,
  (r) => `GET /cfg?key=AKIA${up(r, 16)}`,
  (r) => `GET /x?q=data:text/html,<b>${num(r)}</b>`,
];

interface Packet {
  id: number;
  lane: number;
  text: string;
  malicious: boolean;
  reason: string;
  y: number;
  speed: number;
  status: "falling" | "blocked" | "fp" | "breach" | "delivered";
}

function makePacket(id: number, r: Rng, lanes: number, elapsed: number): Omit<Packet, "y" | "speed" | "status"> {
  const malicious = r() < Math.min(0.58, 0.4 + elapsed / 400);
  const text = (malicious ? pick(r, MALICIOUS) : pick(r, BENIGN))(r);
  const verdict = sanitize(text);
  const f = verdict.findings[0];
  return {
    id,
    lane: Math.floor(r() * lanes),
    text,
    malicious: verdict.findings.length > 0,
    reason: f ? `${CATEGORY_LABEL[f.rule.category]} · ${f.rule.label}` : "clean",
  };
}

const dateKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const seedFrom = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/* ------------------------------------------------------------------ */

interface Stats {
  blocked: number;
  breaches: number;
  falsePositives: number;
  delivered: number;
  missed: Record<string, number>;
}

const KEYS = ["a", "s", "d"];

export function FirewallGame() {
  const reduce = useReducedMotion();
  const { copy } = useApp();
  const ach = useAchievements();
  const arenaRef = useRef<HTMLDivElement>(null);
  const shake = useAnimationControls();
  const elRefs = useRef(new Map<number, HTMLButtonElement>());

  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [mode, setMode] = useState<"endless" | "daily">("endless");
  const [lanes, setLanes] = useState(3);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [banner, setBanner] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const [stats, setStats] = useState<Stats>({ blocked: 0, breaches: 0, falsePositives: 0, delivered: 0, missed: {} });
  const [newBest, setNewBest] = useState(false);

  // Mutable game state for the loop.
  const g = useRef({
    packets: [] as Packet[],
    nextId: 1,
    elapsed: 0,
    spawnIn: 0.6,
    score: 0,
    combo: 0,
    streak: 0,
    lives: 3,
    wave: 1,
    rng: Math.random as Rng,
    stats: { blocked: 0, breaches: 0, falsePositives: 0, delivered: 0, missed: {} } as Stats,
    running: false,
    sound: true,
  });

  useEffect(() => {
    g.current.sound = sound;
  }, [sound]);

  // Tell the dock to get out of the way during a shift.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("as:game", { detail: phase === "playing" }));
    return () => {
      window.dispatchEvent(new CustomEvent("as:game", { detail: false }));
    };
  }, [phase]);

  useEffect(() => {
    const update = () => setLanes(window.innerWidth < 640 ? 2 : 3);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const sfx = (k: Parameters<typeof audio.sfx>[0]) => {
    if (g.current.sound) audio.sfx(k);
  };

  const sync = useCallback(() => {
    const s = g.current;
    setPackets([...s.packets]);
    setScore(s.score);
    setCombo(s.combo);
    setLives(s.lives);
    setStats({ ...s.stats, missed: { ...s.stats.missed } });
  }, []);

  const finish = useCallback(() => {
    const s = g.current;
    s.running = false;
    setPhase("over");
    const best = achievements.getSnapshot().fwBest;
    setNewBest(s.score > best && s.score > 0);
    achievements.recordFirewall(s.score, mode === "daily" ? dateKey() : undefined);
    if (g.current.sound) audio.sfx("over");
  }, [mode]);

  const resolve = useCallback(
    (p: Packet, status: Packet["status"]) => {
      const s = g.current;
      p.status = status;
      if (status === "blocked") {
        const mult = Math.min(8, 1 + Math.floor(s.combo / 5));
        s.score += 100 * mult;
        s.combo += 1;
        s.streak += 1;
        s.stats.blocked += 1;
        if (s.streak >= 25) achievements.unlock("fw-streak");
        sfx("block");
      } else if (status === "fp") {
        s.score = Math.max(0, s.score - 50);
        s.combo = 0;
        s.streak = 0;
        s.stats.falsePositives += 1;
        sfx("fp");
      } else if (status === "breach") {
        s.lives -= 1;
        s.combo = 0;
        s.streak = 0;
        s.stats.breaches += 1;
        s.stats.missed[p.reason] = (s.stats.missed[p.reason] ?? 0) + 1;
        sfx("breach");
        if (!reduce) void shake.start({ x: [0, -8, 7, -5, 3, 0], transition: { duration: 0.35 } });
      } else if (status === "delivered") {
        s.score += 10;
        s.stats.delivered += 1;
      }
      window.setTimeout(() => {
        s.packets = s.packets.filter((x) => x.id !== p.id);
        elRefs.current.delete(p.id);
        setPackets([...s.packets]);
      }, 520);
      sync();
      if (s.lives <= 0 && s.running) finish();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finish, reduce, shake, sync],
  );

  const block = useCallback(
    (p: Packet) => {
      if (!g.current.running || p.status !== "falling") return;
      resolve(p, p.malicious ? "blocked" : "fp");
    },
    [resolve],
  );

  const start = (which: "endless" | "daily") => {
    audio.prime();
    const s = g.current;
    s.packets = [];
    s.nextId = 1;
    s.elapsed = 0;
    s.spawnIn = 0.5;
    s.score = 0;
    s.combo = 0;
    s.streak = 0;
    s.lives = 3;
    s.wave = 1;
    s.rng = which === "daily" ? mulberry32(seedFrom(dateKey())) : Math.random;
    s.stats = { blocked: 0, breaches: 0, falsePositives: 0, delivered: 0, missed: {} };
    s.running = true;
    elRefs.current.clear();
    setMode(which);
    setWave(1);
    setNewBest(false);
    setPhase("playing");
    sync();
    arenaRef.current?.focus({ preventScroll: true });
    arenaRef.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  };

  // Game loop.
  useEffect(() => {
    if (phase !== "playing") return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const s = g.current;
      if (!s.running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      s.elapsed += dt;

      const arena = arenaRef.current;
      const floor = (arena?.clientHeight ?? 440) - 64;

      // Waves every 20 seconds.
      const w = 1 + Math.floor(s.elapsed / 20);
      if (w !== s.wave) {
        s.wave = w;
        setWave(w);
        setBanner(`WAVE ${w} · ${["", "", "botnet detected", "credential stuffing", "APT campaign", "zero-day storm"][Math.min(w, 5)] || "total war"}`);
        sfx("wave");
        window.setTimeout(() => setBanner(null), 1600);
      }

      // Spawning.
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) {
        const interval = Math.max(0.36, 1.05 - s.elapsed * 0.0075);
        s.spawnIn = interval * (0.75 + s.rng() * 0.5);
        const base = makePacket(s.nextId++, s.rng, lanes, s.elapsed);
        s.packets.push({ ...base, y: -60, speed: Math.min(230, 58 + s.elapsed * 1.35 + s.rng() * 22), status: "falling" });
        setPackets([...s.packets]);
      }

      // Movement + floor resolution.
      for (const p of s.packets) {
        if (p.status !== "falling") continue;
        p.y += p.speed * dt;
        const el = elRefs.current.get(p.id);
        if (el) el.style.transform = `translate3d(0, ${p.y}px, 0)`;
        if (p.y >= floor) resolve(p, p.malicious ? "breach" : "delivered");
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lanes]);

  // Keyboard: A/S/D (or 1/2/3) blocks the lowest packet in that lane; Enter restarts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const arena = arenaRef.current;
      if (!arena) return;
      const r = arena.getBoundingClientRect();
      const onScreen = r.top < window.innerHeight * 0.8 && r.bottom > window.innerHeight * 0.2;
      if (!onScreen) return;
      if (phase !== "playing") {
        if ((e.key === "Enter" || e.key === " ") && document.activeElement === arena) {
          e.preventDefault();
          start(mode);
        }
        return;
      }
      const k = e.key.toLowerCase();
      let lane = KEYS.indexOf(k);
      if (lane < 0 && ["1", "2", "3"].includes(k)) lane = Number(k) - 1;
      if (lane < 0 || lane >= lanes) return;
      e.preventDefault();
      const target2 = g.current.packets
        .filter((p) => p.lane === lane && p.status === "falling")
        .sort((a, b) => b.y - a.y)[0];
      if (target2) block(target2);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lanes, mode, block]);

  // Stop when the tab hides.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && g.current.running) finish();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [finish]);

  const total = stats.blocked + stats.breaches + stats.falsePositives;
  const accuracy = total ? Math.round((stats.blocked / total) * 100) : 100;
  const worst = Object.entries(stats.missed).sort((a, b) => b[1] - a[1])[0];
  const mult = Math.min(8, 1 + Math.floor(combo / 5));
  const dailyBest = ach.fwDaily[dateKey()] ?? 0;

  const share = () => {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    void copy(
      `I scored ${score.toLocaleString()} on FIREWALL${mode === "daily" ? ` (daily run ${dateKey()})` : ""}, a log-triage game powered by real LogCleanse rules. ${url}`,
      "Score",
    );
  };

  return (
    <section id="arcade" aria-labelledby="arcade-title" className="relative py-20 sm:py-28">
      <div className="shell">
        <SectionHeader
          id="arcade-title"
          index="04"
          eyebrow="The arcade"
          title="FIREWALL: triage the logs before they breach."
          description="Every log line is judged by the same 18 sanitizer rules as the LogCleanse demo. Block attacks, let real traffic through, and keep the combo alive."
          annotation="§04 · <Firewall /> · ruleset: logcleanse/sanitizer"
        />

        <SpotlightCard
          blueprint={{ label: "<Firewall />", note: `lanes=${lanes} · rAF loop · seeded daily RNG` }}
          innerClassName="flex flex-col gap-3 p-3 sm:p-4"
        >
          {/* HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 font-mono text-[11px]">
            <div className="flex items-center gap-4">
              <span>
                <span className="text-fg-subtle">score </span>
                <span className="metric text-[16px] font-semibold text-fg">{score.toLocaleString()}</span>
              </span>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={mult}
                  initial={{ scale: 1.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn("metric rounded px-1.5 py-0.5", mult > 1 ? "bg-signal-cyan/15 text-signal-cyan" : "text-fg-subtle")}
                >
                  x{mult}
                </motion.span>
              </AnimatePresence>
              <span className="text-fg-subtle">
                combo <span className="metric text-fg-muted">{combo}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1" aria-label={`${lives} lives`}>
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={cn("h-3.5 w-3.5 transition-colors", i < lives ? "fill-signal-rose text-signal-rose" : "text-fg-subtle")}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                ))}
              </span>
              <span className="text-fg-subtle">
                wave <span className="metric text-fg-muted">{wave}</span>
              </span>
              <span className="text-fg-subtle">
                best <span className="metric text-fg-muted">{ach.fwBest.toLocaleString()}</span>
              </span>
              <button
                type="button"
                onClick={() => setSound((v) => !v)}
                aria-label={sound ? "Mute game sounds" : "Unmute game sounds"}
                className="text-fg-subtle hover:text-fg"
              >
                {sound ? <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} /> : <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />}
              </button>
            </div>
          </div>

          {/* Arena */}
          <motion.div
            ref={arenaRef}
            tabIndex={0}
            animate={shake}
            aria-label="Firewall arena. Press A, S or D to block the lowest packet in each lane."
            className="relative h-[460px] overflow-hidden rounded-xl border border-line bg-canvas/80 outline-none focus-visible:ring-1 focus-visible:ring-signal-cyan/60"
          >
            {/* lanes */}
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${lanes}, minmax(0, 1fr))` }}>
              {Array.from({ length: lanes }, (_, i) => (
                <div key={i} className={cn("relative", i > 0 && "border-l border-dashed border-line")}>
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] text-fg-subtle">
                    <span className="kbd">{KEYS[i].toUpperCase()}</span>
                  </span>
                </div>
              ))}
            </div>
            {/* firewall line */}
            <div aria-hidden className="absolute inset-x-0 bottom-[34px] h-px bg-signal-cyan/70 shadow-[0_0_14px_rgb(var(--c-cyan)/0.8)]" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-[34px] bg-signal-cyan/[0.04]" />

            {/* packets */}
            {packets.map((p) => (
              <button
                key={p.id}
                ref={(el) => {
                  if (el) {
                    elRefs.current.set(p.id, el);
                    el.style.transform = `translate3d(0, ${p.y}px, 0)`;
                  }
                }}
                type="button"
                disabled={p.status !== "falling"}
                onPointerDown={(e) => {
                  e.preventDefault();
                  block(p);
                }}
                aria-label={`Block: ${p.text}`}
                className={cn(
                  "absolute top-0 rounded-md border px-2 py-1.5 text-left font-mono text-[10px] leading-snug transition-[background-color,border-color,opacity] duration-200 will-change-transform sm:text-[11px]",
                  p.status === "falling" && "border-line-strong bg-surface-raised/95 text-fg-muted hover:border-signal-cyan/60 hover:text-fg",
                  p.status === "blocked" && "border-signal-emerald/60 bg-signal-emerald/15 text-signal-emerald opacity-0 delay-200",
                  p.status === "fp" && "border-signal-amber/60 bg-signal-amber/15 text-signal-amber opacity-0 delay-200",
                  p.status === "breach" && "border-signal-rose/70 bg-signal-rose/20 text-signal-rose opacity-0 delay-300",
                  p.status === "delivered" && "opacity-0",
                )}
                style={{
                  left: `calc(${(p.lane / lanes) * 100}% + 6px)`,
                  width: `calc(${100 / lanes}% - 12px)`,
                }}
              >
                <span className="line-clamp-3 break-all sm:line-clamp-2">{p.text.replace(/\n/g, " ↵ ")}</span>
                {p.status !== "falling" && p.status !== "delivered" && (
                  <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-wider">
                    {p.status === "blocked" ? `blocked · ${p.reason}` : p.status === "fp" ? "false positive · clean traffic" : `breach · ${p.reason}`}
                  </span>
                )}
              </button>
            ))}

            {/* wave banner */}
            <AnimatePresence>
              {banner && phase === "playing" && (
                <motion.div
                  initial={{ opacity: 0, scale: 1.3, letterSpacing: "0.5em" }}
                  animate={{ opacity: 1, scale: 1, letterSpacing: "0.18em" }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-mono text-[13px] font-semibold uppercase text-signal-cyan"
                >
                  {banner}
                </motion.div>
              )}
            </AnimatePresence>

            {/* start / game over */}
            <AnimatePresence>
              {phase !== "playing" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  className="absolute inset-0 z-10 grid place-items-center bg-canvas/85 p-5 backdrop-blur-sm"
                >
                  {phase === "idle" ? (
                    <div className="max-w-sm text-center">
                      <ShieldCheck className="mx-auto h-8 w-8 text-signal-cyan" strokeWidth={1.25} aria-hidden />
                      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-fg-subtle">night shift · soc desk</p>
                      <h3 className="mt-2 text-[26px] font-semibold tracking-display text-fg">FIREWALL</h3>
                      <ul className="mt-4 space-y-1.5 text-left text-[13px] text-fg-muted">
                        <li>
                          <span className="text-signal-cyan">Click</span> a falling log line, or press{" "}
                          <span className="kbd">A</span> <span className="kbd">S</span> <span className="kbd">D</span>, to block it.
                        </li>
                        <li>Attacks that reach the firewall cost a life. You have three.</li>
                        <li>Blocking clean traffic kills your combo. Every 5 in a row raises the multiplier.</li>
                      </ul>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => start("endless")} className="btn-primary">
                          <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                          Start shift
                        </button>
                        <button type="button" onClick={() => start("daily")} className="btn-ghost">
                          <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                          Daily run
                        </button>
                      </div>
                      <p className="mt-3 font-mono text-[10.5px] text-fg-subtle">
                        best {ach.fwBest.toLocaleString()} · today&apos;s daily {dailyBest.toLocaleString()}
                      </p>
                    </div>
                  ) : (
                    <div className="w-full max-w-sm text-center">
                      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-signal-rose">shift over · firewall breached</p>
                      <motion.p
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 18 }}
                        className="metric mt-2 text-[48px] font-semibold leading-none tracking-display text-fg"
                      >
                        {score.toLocaleString()}
                      </motion.p>
                      {newBest && (
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="mt-2 inline-block rounded border border-signal-emerald/50 px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wider text-signal-emerald"
                        >
                          new personal best
                        </motion.p>
                      )}
                      <dl className="mt-4 grid grid-cols-3 gap-2 font-mono text-[11px]">
                        {[
                          ["blocked", stats.blocked],
                          ["accuracy", `${accuracy}%`],
                          ["false pos.", stats.falsePositives],
                        ].map(([k, v]) => (
                          <div key={k} className="rounded-md border border-line px-2 py-1.5">
                            <dt className="text-fg-subtle">{k}</dt>
                            <dd className="metric text-[14px] text-fg">{v}</dd>
                          </div>
                        ))}
                      </dl>
                      {worst && (
                        <p className="mt-3 text-[12px] text-fg-muted">
                          Most missed: <span className="font-mono text-signal-rose">{worst[0]}</span>
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => start(mode)} className="btn-primary">
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                          Run it back
                        </button>
                        <button type="button" onClick={share} className="btn-ghost">
                          <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                          Share score
                        </button>
                        {mode === "endless" && (
                          <button type="button" onClick={() => start("daily")} className="btn-ghost">
                            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                            Daily
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <p className="px-1 font-hand text-[18px] leading-tight text-fg-muted">
            same rules as the LogCleanse console above. if a line looks innocent but gets flagged, the regex is the judge.
          </p>
        </SpotlightCard>
      </div>
    </section>
  );
}
