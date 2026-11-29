"use client";

import { motion } from "framer-motion";
import { Eraser, Pause, Play, RotateCcw, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { BPM, STEPS, TRACKS, audio, useAudio } from "@/lib/audio";
import { achievements } from "@/lib/achievements";
import { cn } from "@/lib/utils";
import { getVibeColors, rgbStr } from "@/lib/vibe";

const trackLabel = { kick: "KICK", snare: "SNARE", hat: "HAT" } as const;

function Visualizer({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const bars = 32;
    const data = new Uint8Array(64);

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const analyser = audio.getAnalyser();
      if (analyser && (active || audio.getSnapshot().radio)) analyser.getByteFrequencyData(data);
      else data.fill(0);

      const gap = 3;
      const bw = (w - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const v = data[Math.floor((i / bars) * 48)] / 255;
        const bh = Math.max(2, v * h);
        const vc = getVibeColors();
        ctx.fillStyle = i % 4 === 0 ? `rgba(${rgbStr(vc.secondary)},0.85)` : `rgba(${rgbStr(vc.primary)},0.6)`;
        ctx.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return <canvas ref={canvasRef} aria-hidden className="h-16 w-full" />;
}

export function AfterHours() {
  const { beat, ambient, pattern } = useAudio();
  const { plain } = useApp();
  const [step, setStep] = useState(-1);
  const edits = useRef(0);

  useEffect(() => audio.onStep(setStep), []);

  return (
    <section id="afterhours" aria-labelledby="afterhours-title" className="relative py-20 sm:py-28">
      <div className="shell">
        <SectionHeader
          id="afterhours-title"
          index="05"
          eyebrow="After hours"
          title="The server room, after the load test."
          description={`A ${BPM} BPM drum machine synthesized live in your browser with WebAudio. No audio files, no samples. Program the grid and it plays on the next bar.`}
          annotation="§05 · <Sequencer /> · AudioContext · 16 steps"
        />

        <Reveal>
          <SpotlightCard
            blueprint={{ label: "<Sequencer />", note: `look-ahead 120ms · ${BPM} bpm · 1/16` }}
            innerClassName="flex flex-col gap-5 p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={plain}
                  onClick={() => audio.setBeat(!beat)}
                  aria-pressed={beat}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 font-mono text-[12px] transition-colors disabled:opacity-40",
                    beat
                      ? "border-signal-cyan/50 bg-signal-cyan/10 text-signal-cyan"
                      : "border-line-strong bg-fg/[0.03] text-fg hover:bg-fg/[0.06]",
                  )}
                >
                  {beat ? (
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                  ) : (
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                  )}
                  beat: {beat ? "on" : "off"}
                </button>
                <button
                  type="button"
                  disabled={plain}
                  onClick={() => audio.setAmbient(!ambient)}
                  aria-pressed={ambient}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 font-mono text-[12px] transition-colors disabled:opacity-40",
                    ambient
                      ? "border-signal-emerald/50 bg-signal-emerald/10 text-signal-emerald"
                      : "border-line bg-fg/[0.02] text-fg-muted hover:text-fg",
                  )}
                >
                  <Waves className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                  ambient: {ambient ? "on" : "off"}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => audio.resetPattern()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2 font-mono text-[11px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                  reset
                </button>
                <button
                  type="button"
                  onClick={() => audio.clearPattern()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2 font-mono text-[11px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  <Eraser className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                  clear
                </button>
              </div>
            </div>

            {/* Step grid */}
            <div className="thin-scroll -mx-1 overflow-x-auto px-1 pb-1">
              <div className="grid min-w-[560px] gap-2" role="grid" aria-label="Drum sequencer">
                {TRACKS.map((track) => (
                  <div key={track} role="row" className="grid grid-cols-[52px_repeat(16,minmax(0,1fr))] items-center gap-1.5">
                    <span role="rowheader" className="font-mono text-[10.5px] text-fg-subtle">
                      {trackLabel[track]}
                    </span>
                    {pattern[track].map((on, i) => {
                      const playing = beat && step === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          role="gridcell"
                          aria-pressed={on}
                          aria-label={`${trackLabel[track].toLowerCase()} step ${i + 1}`}
                          onClick={() => {
                            audio.toggleStep(track, i);
                            if (beat) {
                              edits.current += 1;
                              if (edits.current >= 3) achievements.unlock("producer");
                            }
                          }}
                          className={cn(
                            "relative h-8 rounded-[5px] border transition-[background-color,border-color,transform] duration-100",
                            i % 4 === 0 ? "border-line-strong" : "border-line",
                            on
                              ? track === "kick"
                                ? "bg-signal-cyan/70"
                                : track === "snare"
                                  ? "bg-signal-emerald/70"
                                  : "bg-fg/50"
                              : "bg-fg/[0.02] hover:bg-fg/[0.06]",
                            playing && "scale-[0.92]",
                            playing && on && "shadow-[0_0_16px_rgb(var(--c-cyan)/0.55)]",
                          )}
                        >
                          {playing && <span aria-hidden className="absolute inset-0 rounded-[4px] bg-white/15" />}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <div className="grid grid-cols-[52px_repeat(16,minmax(0,1fr))] gap-1.5" aria-hidden>
                  <span />
                  {Array.from({ length: STEPS }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1 rounded-full transition-colors duration-75",
                        beat && step === i ? "bg-signal-cyan" : "bg-fg/[0.05]",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-canvas/60 p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[10.5px] text-fg-subtle">
                <span>analyser · fft 128</span>
                <motion.span
                  animate={{ opacity: beat || ambient ? [0.4, 1, 0.4] : 1 }}
                  transition={{ duration: 60 / BPM, repeat: beat || ambient ? Infinity : 0 }}
                  className={beat || ambient ? "text-signal-emerald" : undefined}
                >
                  {beat || ambient ? "live" : "idle"}
                </motion.span>
              </div>
              <Visualizer active={beat || ambient} />
            </div>
            <p className="font-hand text-[19px] leading-tight text-fg-muted">
              turn it on, then scroll back up: the corridor keeps time with you.
            </p>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}
