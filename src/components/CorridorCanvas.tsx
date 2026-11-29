"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { audio } from "@/lib/audio";
import { getVibeColors, rgbStr } from "@/lib/vibe";

/**
 * Wireframe data hall rendered with a hand-rolled perspective projection.
 * Scrolling flies the camera down the aisle; the pointer adds a little parallax.
 * Server racks blink, and packets stream toward the viewer.
 */

const CAM_Y = 1.55;
const NEAR = 0.6;
const FAR = 44;
const RACK_X = 3.3;
const RACK_H = 2.7;
const RACK_D = 2.4;
const RACK_STEP = 3.2;
const RACK_W = 0.85;
const FLOOR_STEP = 1.6;
const LEDS_PER_RACK = 9;
const PACKETS = 28;

const hash = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

interface Packet {
  x: number;
  y: number;
  z: number;
  speed: number;
}

export function CorridorCanvas() {
  const { plain, blueprint } = useApp();
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blueprintRef = useRef(blueprint);

  useEffect(() => {
    blueprintRef.current = blueprint;
  }, [blueprint]);

  useEffect(() => {
    if (plain) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let time = 0;
    let last = performance.now();
    let camZ = window.scrollY * 0.006;
    let camX = 0;
    let pointerX = 0;
    // Kick-drum pulse from the After Hours sequencer: the hall flashes on the beat.
    let pulse = 0;
    const offStep = audio.onStep((step) => {
      if (step >= 0 && audio.getSnapshot().pattern.kick[step]) pulse = 1;
    });

    const packets: Packet[] = Array.from({ length: PACKETS }, (_, i) => ({
      x: -RACK_X + 0.5 + Math.floor(hash(i + 1) * 6) * 1.15,
      y: 0.02,
      z: camZ + NEAR + hash(i + 3) * FAR,
      speed: 2.5 + hash(i + 11) * 5,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointer = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(w, 1) - 0.5) * 2;
    };

    const draw = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduce) time += dt;
      pulse *= Math.pow(0.02, dt);
      const level = audio.getLevel();
      const boost = reduce ? 0 : Math.max(pulse, level * 0.9);
      const vc = getVibeColors();
      const primary = rgbStr(vc.primary);
      const secondary = rgbStr(vc.secondary);

      const targetZ = window.scrollY * 0.006 + (reduce ? 0 : time * 0.22);
      camZ += (targetZ - camZ) * (reduce ? 1 : 0.1);
      camX += (pointerX * 0.45 - camX) * 0.05;

      const f = h * 0.85;
      const cx = w / 2;
      const cy = h * 0.4;
      const ink = blueprintRef.current ? primary : rgbStr(vc.fg);

      // Fade the hall back after the hero so content stays legible.
      const heroFade = Math.max(0.42, 1 - window.scrollY / (h * 1.6));
      canvas.style.opacity = String(heroFade);

      const project = (x: number, y: number, z: number): [number, number, number] | null => {
        const dz = z - camZ;
        if (dz < NEAR) return null;
        const s = f / dz;
        return [cx + (x - camX) * s, cy - (y - CAM_Y) * s, s];
      };
      const fade = (z: number) => {
        const t = 1 - (z - camZ) / FAR;
        return t <= 0 ? 0 : t ** 1.6;
      };
      const line = (a: [number, number, number] | null, b: [number, number, number] | null, alpha: number) => {
        if (!a || !b || alpha <= 0.002) return;
        ctx.strokeStyle = `rgba(${ink},${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      };

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;

      const zNear = camZ + NEAR;
      const zFar = camZ + FAR;

      // Floor + ceiling rails converge on the vanishing point.
      const rails: Array<[number, number, number]> = [];
      for (let x = -RACK_X + 0.5; x <= RACK_X - 0.5 + 1e-6; x += 1.15) rails.push([x, 0, 0.26]);
      rails.push([-1.2, 3.3, 0.2], [-0.8, 3.3, 0.2], [0.8, 3.3, 0.2], [1.2, 3.3, 0.2]);
      for (const [x, y, a] of rails) {
        const p0 = project(x, y, zNear + 0.01);
        const p1 = project(x, y, zFar);
        if (!p0 || !p1) continue;
        const grad = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
        grad.addColorStop(0, `rgba(${ink},${a})`);
        grad.addColorStop(1, `rgba(${ink},0)`);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.stroke();
      }

      // Floor tiles and ceiling tray rungs.
      for (let z = Math.ceil(zNear / FLOOR_STEP) * FLOOR_STEP; z < zFar; z += FLOOR_STEP) {
        const a = fade(z);
        line(project(-RACK_X, 0, z), project(RACK_X, 0, z), 0.2 * a * (1 + boost * 1.4));
        line(project(-1.2, 3.3, z), project(1.2, 3.3, z), 0.11 * a);
      }

      // Racks on both sides of the aisle.
      const first = Math.floor(zNear / RACK_STEP) - 1;
      const lastRack = Math.ceil(zFar / RACK_STEP);
      for (let k = lastRack; k >= first; k--) {
        const z0 = k * RACK_STEP;
        const z1 = z0 + RACK_D;
        const a = Math.max(fade(z0), fade(z1));
        if (a <= 0) continue;
        for (const side of [-1, 1]) {
          const x = side * RACK_X;
          const xo = x + side * RACK_W;
          const bl = project(x, 0, Math.max(z0, zNear + 0.02));
          const tl = project(x, RACK_H, Math.max(z0, zNear + 0.02));
          const br = project(x, 0, z1);
          const tr = project(x, RACK_H, z1);
          if (!br || !tr) continue;

          // Side face (the one facing the aisle).
          if (bl && tl) {
            ctx.fillStyle = `rgba(${rgbStr(vc.canvas)},${0.8 * a})`;
            ctx.beginPath();
            ctx.moveTo(bl[0], bl[1]);
            ctx.lineTo(tl[0], tl[1]);
            ctx.lineTo(tr[0], tr[1]);
            ctx.lineTo(br[0], br[1]);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = `rgba(${ink},${0.36 * a})`;
            ctx.stroke();
          }
          // Front face toward the camera.
          if (z0 > zNear) {
            line(project(x, 0, z0), project(xo, 0, z0), 0.3 * a);
            line(project(x, RACK_H, z0), project(xo, RACK_H, z0), 0.3 * a);
            line(project(xo, 0, z0), project(xo, RACK_H, z0), 0.22 * a);
          }
          // Shelves.
          for (let s = 1; s <= 4; s++) {
            const y = (RACK_H / 5) * s;
            line(project(x, y, Math.max(z0, zNear + 0.02)), project(x, y, z1), 0.14 * a);
          }
          // Blinking LEDs.
          for (let i = 0; i < LEDS_PER_RACK; i++) {
            const seed = k * 97 + i * 13 + (side > 0 ? 5 : 0);
            const u = 0.08 + hash(seed) * 0.84;
            const v = 0.1 + hash(seed + 1) * 0.8;
            const lz = z0 + u * RACK_D;
            if (lz < zNear + 0.05) continue;
            const p = project(x, v * RACK_H, lz);
            if (!p) continue;
            const blink = reduce ? 1 : Math.sin(time * (1.5 + hash(seed + 2) * 5) + hash(seed + 3) * 6.28);
            if (blink < -0.2) continue;
            const color = hash(seed + 4) > 0.55 ? secondary : primary;
            const r = Math.min(2.2, Math.max(0.6, p[2] * 0.022));
            ctx.fillStyle = `rgba(${color},${Math.min(1, (0.35 + 0.55 * Math.max(0, blink) + boost * 0.5) * fade(lz))})`;
            ctx.fillRect(p[0] - r, p[1] - r * 0.6, r * 2, r * 1.2);
          }
        }
      }

      // Packets streaming toward the viewer.
      ctx.lineCap = "round";
      for (const pkt of packets) {
        if (!reduce) pkt.z -= pkt.speed * (1 + boost * 2.5) * dt;
        if (pkt.z - camZ < NEAR + 0.2 || pkt.z - camZ > FAR) {
          pkt.z = camZ + FAR * (0.6 + Math.random() * 0.4);
          pkt.x = -RACK_X + 0.5 + Math.floor(Math.random() * 6) * 1.15;
        }
        const a = fade(pkt.z);
        const head = project(pkt.x, pkt.y, pkt.z);
        const tail = project(pkt.x, pkt.y, pkt.z + 0.9);
        if (!head || !tail) continue;
        ctx.lineWidth = Math.min(2.2, Math.max(0.6, head[2] * 0.012));
        ctx.strokeStyle = `rgba(${primary},${Math.min(1, 0.6 + boost * 0.4) * a})`;
        ctx.beginPath();
        ctx.moveTo(head[0], head[1]);
        ctx.lineTo(tail[0], tail[1]);
        ctx.stroke();
      }
      ctx.lineCap = "butt";

      raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      offStep();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [plain, reduce]);

  if (plain) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
