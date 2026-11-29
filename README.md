# Ayush Sinha · Portfolio

Next.js (App Router) · TypeScript · Tailwind CSS · Framer Motion · cmdk · Lucide

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Editing content

Every fact on the site lives in `src/data/portfolio.ts`. Project repositories are the
`repoSlug` / `repoUrl` fields on each entry in `projects`. DaedalusAI's Kafka topic
names are in `daedalusPipeline`.

## Play

- **FIREWALL** (`FirewallGame.tsx`): log-triage arcade game. Lines are judged by the real LogCleanse rule set in `src/lib/sanitizer.ts`. Click or press A/S/D to block; combos, waves, lives, personal best, a seeded **daily run** and a share button.
- **Achievements** (`src/lib/achievements.ts`): 27 achievements tied to exploring the work (case studies, demos, shell, hunt, game), XP and clearance levels GUEST → ROOT, hints with "take me there", returning-visitor welcome. Progress is per browser (localStorage).
- **Trophy room** (`achievements/TrophyRoom.tsx`), unlock toasts (`achievements/AchievementLayer.tsx`), level chip in the nav, trophy in the dock.
- **Secret Root vibe**: unlocked by the Konami code or by reaching ROOT.

## Vibes

- **Vibe engine** (`src/lib/vibe.ts`): Midnight, Synthwave, Phosphor (CRT) and Ember. Every color is an RGB CSS variable, so a vibe repaints the DOM, the WebGL particles and the canvases together, revealed as a circle expanding from the click (View Transitions API).
- **lofi.ayush.fm** (`setRadio` in `src/lib/audio.ts`): generative lo-fi. Jazz voicings over a ii-V-I-vi turnaround, tape wobble, pentatonic random-walk melody, swung brush drums, vinyl crackle. Synthesized live, no files.
- **Audio-reactive**: the particle film and the data hall pulse with the music's low end (`audio.getLevel()`).
- **Dock** (`Dock.tsx`): macOS-style magnifying dock for terminal, palette, vibe, radio, beat, ambient, telemetry, hunt and top.
- **Film grain and CRT** overlays, toggled from the vibe panel.

## The show

- **Particle film** (`ParticleFilm.tsx`): 14k GPU particles in a pinned scroll sequence, morphing name → agent DAG → error surface → shield → network sphere. Raw WebGL, one draw call, morphing and turbulence in the vertex shader, cursor repulsion. Stages live in `storyStages`.
- **Terminal** (`Terminal.tsx`): press <kbd>`</kbd> anywhere. `help`, `neofetch`, `open <project>`, `cd <section>`, `sanitize <text>`, `grad`, `beat on`, tab completion and history.
- **ask** (`src/lib/agent.ts`): BM25 retrieval over this site's own data with a visible planner → retriever → writer trace. No LLM; nothing leaves the browser.
- **System HUD** (`SystemHUD.tsx`): turn on SYS_TELEMETRY for live fps, worst frame, scroll, DOM nodes, heap, audio and uptime.
- **Data hall**: `CorridorCanvas.tsx` renders a wireframe server aisle; scroll flies the camera, the pointer adds parallax, and it pulses on the kick drum.
- **Boot sequence**: once per session; any key or click skips it. Replay from the palette.
- **Rogue packets**: 5 anomalies hide across sections (`anomalies` in `portfolio.ts`). Click to quarantine; progress lives in Contact.
- **Audio**: `ambient` drone and `beat` (128 BPM) synthesized with WebAudio in `src/lib/audio.ts`. No audio files.
- **After Hours**: 16-step sequencer with a live analyser.
- **Skip the show**: plain text-only version (`PlainView.tsx`), no canvas, motion, audio or game.
- **Resume**: drop `resume.pdf` into `public/` and set `resumeUrl: "/resume.pdf"` in `profile`.

## Structure

```
src/
  app/
    layout.tsx            fonts (Geist, JetBrains Mono), metadata, Blueprint pre-paint script
    page.tsx              section composition
    globals.css           design tokens, spotlight border, Blueprint mode, cmdk styles
    icon.svg
  components/
    providers/AppProvider.tsx   Blueprint state, palette, drawer, toasts, Cmd/Ctrl+K
    Navbar.tsx                  floating dock + active-section indicator
    BlueprintToggle.tsx         [ ] SYS_TELEMETRY switch
    CommandPalette.tsx          cmdk palette
    HeroBento.tsx               hero + telemetry matrix
    ProjectShowcase.tsx         flagship cards
    CaseStudyDrawer.tsx         Architecture / Decisions / Benchmarks slide-over
    SkillsMatrix.tsx            filterable capability matrix
    ExperienceGrid.tsx          leadership / credentials bento
    ContactDock.tsx             contact rows + footer
    widgets/
      DaedalusPipeline.tsx      6-stage agent DAG inspector
      NumGradBench.tsx          benchmark toggle + live finite-difference check
      LogCleanseConsole.tsx     client-side sanitizer console
    ui/                         SpotlightCard, SectionHeader, Reveal, BrandIcons
  data/portfolio.ts
  lib/
    sanitizer.ts          JS port of LogCleanse's SecuritySanitizer (18 rules)
    hooks.ts, utils.ts
```

## Keyboard

- `Cmd/Ctrl + K`: command palette (arrow keys to move, Enter to run, Esc to close)
- `Esc`: closes the palette or the case-study drawer
- Arrow keys move between pipeline stages, benchmark tabs and drawer tabs
