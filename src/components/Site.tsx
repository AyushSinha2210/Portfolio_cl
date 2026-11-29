"use client";

import { useApp } from "@/components/providers/AppProvider";
import { AfterHours } from "@/components/AfterHours";
import { BootSequence } from "@/components/BootSequence";
import { CaseStudyDrawer } from "@/components/CaseStudyDrawer";
import { CommandPalette } from "@/components/CommandPalette";
import { ContactDock } from "@/components/ContactDock";
import { CorridorCanvas } from "@/components/CorridorCanvas";
import { Dock } from "@/components/Dock";
import { ExperienceGrid } from "@/components/ExperienceGrid";
import { FirewallGame } from "@/components/FirewallGame";
import { AchievementLayer } from "@/components/achievements/AchievementLayer";
import { TrophyRoom } from "@/components/achievements/TrophyRoom";
import { HeroBento } from "@/components/HeroBento";
import { LogTicker } from "@/components/LogTicker";
import { Navbar } from "@/components/Navbar";
import { ParticleFilm } from "@/components/ParticleFilm";
import { PlainView } from "@/components/PlainView";
import { ProjectShowcase } from "@/components/ProjectShowcase";
import { RogueHunt } from "@/components/RogueHunt";
import { SkillsMatrix } from "@/components/SkillsMatrix";
import { SystemHUD } from "@/components/SystemHUD";
import { Terminal } from "@/components/Terminal";
import { ScrollProgress } from "@/components/motion/Effects";

/** Switches between the full experience and the plain "skip the show" view. */
export function Site() {
  const { plain } = useApp();

  return (
    <>
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-fg focus:px-3 focus:py-2 focus:text-[13px] focus:text-canvas"
      >
        Skip to work
      </a>
      <div aria-hidden className="boot-cover" />
      <div aria-hidden className="paper" />
      <div aria-hidden className="canvas-grid" />
      <div aria-hidden className="grain" />
      <div aria-hidden className="crt" />
      <CorridorCanvas />
      <Navbar />

      {plain ? (
        <PlainView />
      ) : (
        <>
          <ScrollProgress />
          <main className="relative z-[1]">
            <HeroBento />
            <LogTicker />
            <ParticleFilm />
            <ProjectShowcase />
            <SkillsMatrix />
            <ExperienceGrid />
            <FirewallGame />
            <AfterHours />
            <ContactDock />
          </main>
          <RogueHunt />
          <SystemHUD />
          <Dock />
          <BootSequence />
        </>
      )}

      <AchievementLayer />
      <TrophyRoom />
      <CommandPalette />
      <Terminal />
      <CaseStudyDrawer />
    </>
  );
}
