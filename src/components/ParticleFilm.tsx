"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ArrowDown, PanelRightOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { storyStages, type StoryShape } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { achievements } from "@/lib/achievements";
import { audio } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { getVibeColors } from "@/lib/vibe";

/* ================================================================== */
/* Shape generation (CPU, once)                                        */
/* World space: x ∈ [-1.6, 1.6], y ∈ [-0.85, 0.85], z small            */
/* ================================================================== */

type Vec3Array = Float32Array;

function rand(seed: number) {
  // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rasterizes a 2D drawing and samples `count` points from its filled pixels. */
function sampleDrawing(
  count: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  seed: number,
  worldW = 3.2,
): Vec3Array {
  const W = 1000;
  const H = 500;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  draw(ctx, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (data[(y * W + x) * 4] > 128) pts.push(x, y);
    }
  }
  const r = rand(seed);
  const out = new Float32Array(count * 3);
  const n = pts.length / 2 || 1;
  const scale = worldW / W;
  for (let i = 0; i < count; i++) {
    const k = Math.floor(r() * n) * 2;
    const px = (pts[k] ?? W / 2) + (r() - 0.5) * 2;
    const py = (pts[k + 1] ?? H / 2) + (r() - 0.5) * 2;
    out[i * 3] = (px - W / 2) * scale;
    out[i * 3 + 1] = -(py - H / 2) * scale;
    out[i * 3 + 2] = (r() - 0.5) * 0.12;
  }
  return out;
}

function buildShape(shape: StoryShape, count: number, font: string): Vec3Array {
  switch (shape) {
    case "name":
      return sampleDrawing(
        count,
        (ctx, w, h) => {
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `800 190px ${font}`;
          ctx.fillText("AYUSH", w / 2, h * 0.3);
          ctx.fillText("SINHA", w / 2, h * 0.72);
        },
        11,
      );

    case "dag":
      return sampleDrawing(
        count,
        (ctx, w, h) => {
          // Snake layout: 3 nodes left→right, then 3 right→left.
          const xs = [0.2, 0.5, 0.8];
          const nodes = [
            ...xs.map((x) => [x * w, h * 0.3]),
            ...[...xs].reverse().map((x) => [x * w, h * 0.72]),
          ];
          ctx.lineWidth = 9;
          ctx.lineCap = "round";
          for (let i = 0; i < nodes.length - 1; i++) {
            const [x1, y1] = nodes[i];
            const [x2, y2] = nodes[i + 1];
            const ang = Math.atan2(y2 - y1, x2 - x1);
            const r = 62;
            const sx = x1 + Math.cos(ang) * r;
            const sy = y1 + Math.sin(ang) * r;
            const ex = x2 - Math.cos(ang) * (r + 8);
            const ey = y2 - Math.sin(ang) * (r + 8);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            // arrowhead
            ctx.beginPath();
            ctx.moveTo(ex + Math.cos(ang) * 6, ey + Math.sin(ang) * 6);
            ctx.lineTo(ex - Math.cos(ang - 0.5) * 26, ey - Math.sin(ang - 0.5) * 26);
            ctx.lineTo(ex - Math.cos(ang + 0.5) * 26, ey - Math.sin(ang + 0.5) * 26);
            ctx.closePath();
            ctx.fill();
          }
          ctx.lineWidth = 14;
          nodes.forEach(([x, y], i) => {
            ctx.beginPath();
            ctx.arc(x, y, 58, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = `700 46px ${font}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(i + 1).padStart(2, "0"), x, y + 2);
          });
        },
        23,
      );

    case "surface": {
      // Error surface z = f(u, v) drawn as a wireframe mesh, viewed from above.
      const r = rand(37);
      const out = new Float32Array(count * 3);
      const tilt = -0.62;
      const c = Math.cos(tilt);
      const s = Math.sin(tilt);
      const LINES = 7;
      for (let i = 0; i < count; i++) {
        let u = r() * 2 - 1;
        let v = r() * 2 - 1;
        const kind = r();
        // 85% of points sit on mesh lines so the grid reads; the rest dust the surface.
        if (kind < 0.425) u = Math.round(u * LINES) / LINES;
        else if (kind < 0.85) v = Math.round(v * LINES) / LINES;
        const height = 0.38 * Math.sin(u * 2.8) * Math.cos(v * 2.4) + 0.1 * Math.cos((u - v) * 4.2);
        const x = u * 1.25;
        const zz = v * 0.95;
        out[i * 3] = x;
        out[i * 3 + 1] = height * c - zz * s - 0.12;
        out[i * 3 + 2] = height * s + zz * c - 0.25;
      }
      return out;
    }

    case "shield":
      return sampleDrawing(
        count,
        (ctx, w, h) => {
          const cx = w / 2;
          const top = h * 0.06;
          const bottom = h * 0.95;
          const half = 150;
          ctx.lineWidth = 16;
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(cx, top);
          ctx.quadraticCurveTo(cx + half * 0.6, top + 40, cx + half, top + 30);
          ctx.lineTo(cx + half, h * 0.45);
          ctx.quadraticCurveTo(cx + half, h * 0.78, cx, bottom);
          ctx.quadraticCurveTo(cx - half, h * 0.78, cx - half, h * 0.45);
          ctx.lineTo(cx - half, top + 30);
          ctx.quadraticCurveTo(cx - half * 0.6, top + 40, cx, top);
          ctx.closePath();
          ctx.stroke();
          ctx.lineWidth = 20;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx - 62, h * 0.5);
          ctx.lineTo(cx - 14, h * 0.62);
          ctx.lineTo(cx + 70, h * 0.36);
          ctx.stroke();
          // Redacted log lines on either side.
          ctx.lineWidth = 12;
          [0.28, 0.44, 0.6, 0.76].forEach((y, i) => {
            ctx.beginPath();
            ctx.moveTo(w * 0.05, h * y);
            ctx.lineTo(w * (0.27 - (i % 2) * 0.06), h * y);
            ctx.moveTo(w * (0.73 + (i % 2) * 0.06), h * y);
            ctx.lineTo(w * 0.95, h * y);
            ctx.stroke();
          });
        },
        53,
      );

    case "sphere": {
      const r = rand(71);
      const out = new Float32Array(count * 3);
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        let x: number;
        let y: number;
        let z: number;
        if (i % 5 === 0) {
          // orbital ring
          const a = r() * Math.PI * 2;
          const rr = 1.45 + (r() - 0.5) * 0.03;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr * 0.18;
          z = Math.sin(a) * rr;
        } else {
          const yy = 1 - (i / (count - 1)) * 2;
          const radius = Math.sqrt(1 - yy * yy);
          const theta = golden * i;
          const R = 0.82;
          x = Math.cos(theta) * radius * R;
          y = yy * R;
          z = Math.sin(theta) * radius * R;
        }
        out[i * 3] = x;
        out[i * 3 + 1] = y;
        out[i * 3 + 2] = z;
      }
      return out;
    }
  }
}

/* ================================================================== */
/* WebGL                                                                */
/* ================================================================== */

const VERT = `
attribute vec3 a0;
attribute vec3 a1;
attribute vec3 a2;
attribute vec3 a3;
attribute vec3 a4;
attribute vec4 aRand;
uniform float uStage;
uniform float uTime;
uniform float uAspect;
uniform float uFit;
uniform float uPixel;
uniform float uMotion;
uniform vec2 uOffset;
uniform vec2 uMouse;
uniform float uAudio;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
varying float vAlpha;
varying vec3 vColor;

float seg(float s, float k) {
  float t = clamp((s - k) * 1.7 - aRand.x * 0.7, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
vec3 rotY(vec3 p, float a) {
  float c = cos(a); float s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}

void main() {
  float t1 = seg(uStage, 0.0);
  float t2 = seg(uStage, 1.0);
  float t3 = seg(uStage, 2.0);
  float t4 = seg(uStage, 3.0);
  vec3 p = mix(a0, a1, t1);
  p = mix(p, a2, t2);
  p = mix(p, a3, t3);
  p = mix(p, a4, t4);

  float trans = t1 * (1.0 - t1) + t2 * (1.0 - t2) + t3 * (1.0 - t3) + t4 * (1.0 - t4);
  float ph = aRand.w * 6.2831;
  p += vec3(
    sin(uTime * 1.3 + ph + p.y * 3.0),
    cos(uTime * 1.1 + ph + p.x * 3.0),
    sin(uTime * 0.9 + ph * 1.7)
  ) * trans * 2.2 * uMotion;
  p += vec3(sin(uTime * 0.8 + ph), cos(uTime * 0.7 + ph * 1.3), 0.0) * 0.006 * uMotion;

  float spin = (0.22 * sin(uTime * 0.35) * (1.0 - t4) + t4 * uTime * 0.4 + t2 * (1.0 - t3) * 0.35 * sin(uTime * 0.5)) * uMotion;
  p = rotY(p, spin);
  // Audio-reactive breathing: the shape swells and shimmers with the bass.
  p *= 1.0 + uAudio * 0.07 * (0.6 + 0.4 * sin(ph * 3.0));
  p += normalize(p + 0.0001) * uAudio * 0.05 * sin(uTime * 9.0 + ph * 4.0) * uMotion;
  p *= uFit;

  float camZ = 3.4;
  float persp = 2.0 / (camZ - p.z);
  vec2 sp = p.xy * persp + uOffset;

  vec2 m = vec2(uMouse.x * uAspect, uMouse.y);
  vec2 d = sp - m;
  float dist = length(d);
  sp += (d / (dist + 0.0001)) * smoothstep(0.32, 0.0, dist) * 0.16 * uMotion;

  gl_Position = vec4(sp.x / uAspect, sp.y, 0.0, 1.0);
  gl_PointSize = (1.0 + aRand.y * 1.9) * uPixel * persp * 1.55 * (1.0 + uAudio * 0.9);

  vAlpha = (0.45 + 0.55 * aRand.y) * (0.75 + 0.25 * persp);
  vec3 cyan = uC1;
  vec3 emerald = uC2;
  vec3 ivory = uC3;
  vColor = mix(cyan, emerald, step(0.62, aRand.z));
  vColor = mix(vColor, ivory, step(0.84, aRand.z));
  vColor = mix(vColor, ivory, trans * 2.5);
}
`;

const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = dot(c, c);
  if (r > 0.25) discard;
  float a = smoothstep(0.25, 0.0, r) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) ?? "shader compile failed");
  }
  return sh;
}

/* ================================================================== */
/* Component                                                            */
/* ================================================================== */

export function ParticleFilm() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef(0);
  const reduce = useReducedMotion();
  const { openProject } = useApp();
  const [stage, setStage] = useState(0);
  const [supported, setSupported] = useState(true);
  const [ready, setReady] = useState(false);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const s = Math.min(storyStages.length - 1, Math.max(0, v * (storyStages.length - 0.6) - 0.15));
    stageRef.current = s;
    setStage(Math.round(s));
    if (s >= storyStages.length - 1.05) achievements.unlock("film");
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) {
      setSupported(false);
      return;
    }

    let disposed = false;
    let raf = 0;
    let visible = false;
    const cleanups: Array<() => void> = [];

    const start = async () => {
      try {
        await document.fonts?.ready;
      } catch {
        // continue with fallback font metrics
      }
      if (disposed) return;

      const mobile = window.innerWidth < 768;
      const COUNT = mobile ? 6500 : 14000;
      const font = getComputedStyle(document.body).fontFamily || "sans-serif";
      const shapes = storyStages.map((s) => buildShape(s.shape, COUNT, font));

      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link failed");
      gl.useProgram(prog);

      const bind = (name: string, data: Float32Array, size: number) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      shapes.forEach((shape, i) => bind(`a${i}`, shape, 3));
      const r = rand(99);
      const rnd = new Float32Array(COUNT * 4);
      for (let i = 0; i < rnd.length; i++) rnd[i] = r();
      bind("aRand", rnd, 4);

      const u = (name: string) => gl.getUniformLocation(prog, name);
      const uStage = u("uStage");
      const uTime = u("uTime");
      const uAspect = u("uAspect");
      const uFit = u("uFit");
      const uPixel = u("uPixel");
      const uMotion = u("uMotion");
      const uOffset = u("uOffset");
      const uMouse = u("uMouse");
      const uAudio = u("uAudio");
      const uC1 = u("uC1");
      const uC2 = u("uC2");
      const uC3 = u("uC3");

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(0, 0, 0, 0);

      let w = 0;
      let h = 0;
      let dpr = 1;
      const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      resize();
      window.addEventListener("resize", resize);
      cleanups.push(() => window.removeEventListener("resize", resize));

      const mouse = { x: 9, y: 9, tx: 9, ty: 9 };
      const onMove = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        mouse.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      };
      const onLeave = () => {
        mouse.tx = 9;
        mouse.ty = 9;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerleave", onLeave);
      });


      let shown = stageRef.current;
      let time = 0;
      let last = performance.now();
      const motion = reduce ? 0 : 1;

      const frame = (now: number) => {
        if (disposed || !visible) return;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        time += dt * motion;
        shown += (stageRef.current - shown) * (reduce ? 1 : Math.min(1, dt * 3.2));
        mouse.x += (mouse.tx - mouse.x) * 0.15;
        mouse.y += (mouse.ty - mouse.y) * 0.15;

        const aspect = w / Math.max(h, 1);
        const wide = w >= 1024;
        const halfW = wide ? aspect * 0.5 : aspect * 0.92;
        const fit = Math.min(1.05, halfW / 0.98, 0.92 / 0.6);
        const offsetX = wide ? aspect * 0.36 : 0;
        const offsetY = wide ? 0 : 0.28;

        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uStage, shown);
        gl.uniform1f(uTime, time);
        gl.uniform1f(uAspect, aspect);
        gl.uniform1f(uFit, fit);
        gl.uniform1f(uPixel, dpr * Math.max(0.8, Math.min(1.4, h / 850)));
        gl.uniform1f(uMotion, motion);
        gl.uniform2f(uOffset, offsetX, offsetY);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        const vc = getVibeColors();
        gl.uniform3f(uC1, vc.primary[0] / 255, vc.primary[1] / 255, vc.primary[2] / 255);
        gl.uniform3f(uC2, vc.secondary[0] / 255, vc.secondary[1] / 255, vc.secondary[2] / 255);
        gl.uniform3f(uC3, vc.fg[0] / 255, vc.fg[1] / 255, vc.fg[2] / 255);
        gl.uniform1f(uAudio, reduce ? 0 : audio.getLevel());
        gl.drawArrays(gl.POINTS, 0, COUNT);
        raf = requestAnimationFrame(frame);
      };

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(frame);
        }
      });
      io.observe(canvas);
      cleanups.push(() => io.disconnect());

      setReady(true);
    };

    start().catch(() => setSupported(false));

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((fn) => fn());
    };
  }, [reduce]);

  const current = storyStages[stage];

  return (
    <section
      ref={sectionRef}
      id="story"
      aria-label="Particle film: five systems, one particle field"
      className="relative"
      style={{ height: `${storyStages.length * 95}vh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-canvas/85">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_68%_50%,rgb(var(--c-cyan)/0.06),transparent_70%)]" />
        <canvas
          ref={canvasRef}
          aria-hidden
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}
        />

        {/* Captions */}
        <div className="shell pointer-events-none relative flex h-full items-end pb-16 lg:items-center lg:pb-0">
          <div className="pointer-events-auto w-full max-w-[420px] rounded-2xl border border-line bg-canvas/60 p-5 backdrop-blur-md lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="fig">{current.kicker.toLowerCase()}</p>
                <h2 className="display mt-3 text-[40px] leading-[0.98] text-fg sm:text-[60px]">
                  {current.title}
                </h2>
                <p className="mt-4 text-[14.5px] leading-relaxed text-fg-muted sm:text-[15.5px]">{current.body}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {current.metric && (
                    <span className="chip">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal-cyan" />
                      {current.metric}
                    </span>
                  )}
                  {current.projectId && (
                    <button
                      type="button"
                      onClick={() => openProject(current.projectId!)}
                      className="inline-flex items-center gap-1.5 text-[13px] text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
                    >
                      <PanelRightOpen className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      case study
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
            {!supported && (
              <p className="mt-4 font-mono text-[11px] text-fg-subtle">WebGL unavailable: showing captions only.</p>
            )}
          </div>
        </div>

        {/* Stage rail */}
        <ol
          aria-hidden
          className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-3 sm:right-8"
        >
          {storyStages.map((s, i) => (
            <li key={s.shape} className="flex items-center justify-end gap-2">
              <span
                className={cn(
                  "hidden font-mono text-[10px] uppercase tracking-[0.08em] transition-opacity duration-300 lg:inline",
                  i === stage ? "text-fg-muted opacity-100" : "opacity-0",
                )}
              >
                {s.shape}
              </span>
              <span
                className={cn(
                  "block h-px transition-all duration-500",
                  i === stage ? "w-8 bg-signal-cyan" : i < stage ? "w-4 bg-fg-subtle" : "w-4 bg-line-strong",
                )}
              />
            </li>
          ))}
        </ol>

        {stage === 0 && (
          <motion.div
            aria-hidden
            className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 font-mono text-[10.5px] text-fg-subtle lg:flex"
            animate={reduce ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <ArrowDown className="h-3 w-3" strokeWidth={1.5} />
            scroll to reassemble
          </motion.div>
        )}
      </div>
    </section>
  );
}
