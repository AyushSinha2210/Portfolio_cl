import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Every color is RGB channels in a CSS variable, so vibes can repaint the
      // whole site at runtime and opacity modifiers (`/30`) still work.
      colors: {
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--c-surface) / <alpha-value>)",
          raised: "rgb(var(--c-raised) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--c-line) / 0.08)",
          strong: "rgb(var(--c-line) / 0.14)",
        },
        fg: {
          DEFAULT: "rgb(var(--c-fg) / <alpha-value>)",
          muted: "rgb(var(--c-muted) / <alpha-value>)",
          subtle: "rgb(var(--c-subtle) / <alpha-value>)",
        },
        ink: "rgb(var(--c-fg) / <alpha-value>)",
        stamp: "rgb(var(--c-amber) / <alpha-value>)",
        signal: {
          cyan: "rgb(var(--c-cyan) / <alpha-value>)",
          emerald: "rgb(var(--c-emerald) / <alpha-value>)",
          amber: "rgb(var(--c-amber) / <alpha-value>)",
          rose: "rgb(var(--c-rose) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        hand: ["var(--font-hand)", "cursive"],
      },
      letterSpacing: {
        display: "-0.03em",
      },
      borderRadius: {
        card: "10px",
      },
      maxWidth: {
        shell: "1120px",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "100%": { transform: "scale(2.4)", opacity: "0" },
        },
        "dash-flow": {
          to: { strokeDashoffset: "-16" },
        },
        marquee: {
          to: { transform: "translateX(-50%)" },
        },
        "riso-drift": {
          "0%, 100%": { translate: "var(--mis) calc(var(--mis) * -0.6)" },
          "50%": { translate: "calc(var(--mis) * 1.6) calc(var(--mis) * -0.2)" },
        },
        enter: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "none" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.8s cubic-bezier(0.2, 0.6, 0.3, 1) infinite",
        "dash-flow": "dash-flow 0.9s linear infinite",
        marquee: "marquee 60s linear infinite",
        "riso-drift": "riso-drift 6s ease-in-out infinite",
        enter: "enter 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
