"use client";

import { motion } from "framer-motion";
import { Command, Search } from "lucide-react";
import { navSections, profile } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";
import { BlueprintToggle } from "@/components/BlueprintToggle";
import { useEffect, useRef, useState } from "react";
import { achievements, levelFor, useAchievements } from "@/lib/achievements";
import { useActiveSection, useIsMac } from "@/lib/hooks";
import { cn, scrollToSection } from "@/lib/utils";

const SECTION_IDS = navSections.map((s) => s.id);

export function Navbar() {
  const { setPaletteOpen, plain, setPlain, setTrophyOpen } = useApp();
  const ach = useAchievements();
  const xp = achievements.xp(ach);
  const lvl = levelFor(xp);
  const logoClicks = useRef(0);
  const active = useActiveSection(SECTION_IDS);
  const isMac = useIsMac();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 transition-[padding] duration-300 sm:px-4",
        scrolled ? "pt-2.5" : "pt-4",
      )}
    >
      <nav
        aria-label="Primary"
        className={cn(
          "pointer-events-auto flex w-full max-w-[1120px] items-center gap-1 rounded-full border px-2 py-1.5 transition-all duration-300",
          scrolled
            ? "border-line-strong bg-canvas/80 shadow-[0_10px_40px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection("top");
            logoClicks.current += 1;
            if (logoClicks.current >= 5) achievements.unlock("persistence");
          }}
          className="group flex h-8 items-baseline gap-1.5 rounded-full px-2.5 pt-1 text-fg"
        >
          <span className="font-hand text-[24px] leading-none text-signal-cyan transition-transform duration-300 group-hover:-rotate-6">
            {profile.name.split(" ")[0].toLowerCase()}
          </span>
          <span className="display hidden whitespace-nowrap text-[17px] italic leading-none text-fg-muted sm:inline lg:hidden xl:inline">
            {profile.name.split(" ").slice(1).join(" ").toLowerCase()}
          </span>
        </a>

        <ul className="ml-1 hidden items-center lg:flex">
          {navSections
            .filter((section) => !(plain && section.id === "afterhours"))
            .map((section) => {
            const isActive = active === section.id;
            return (
              <li key={section.id} className="relative">
                <a
                  href={`#${section.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(section.id);
                  }}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-mono text-[12px] lowercase transition-colors",
                    isActive ? "text-fg" : "text-fg-muted hover:text-fg",
                  )}
                >
                  <span className={cn("metric text-[10px]", isActive ? "text-signal-cyan" : "text-fg-subtle")}>
                    {section.index}
                  </span>
                  <span className="relative">{section.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden
                      className="absolute inset-x-2.5 bottom-[3px] h-[2px] rounded-full bg-signal-cyan"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto flex items-center gap-1">
          {!plain && (
            <button
              type="button"
              onClick={() => setTrophyOpen(true)}
              title={`${xp} xp${lvl.next ? ` · ${lvl.next.min - xp} to ${lvl.next.name}` : ""}`}
              className="hidden h-8 flex-col justify-center gap-[3px] rounded-full px-2 md:flex"
            >
              <span className="whitespace-nowrap font-mono text-[10px] leading-none text-fg-muted">
                lvl <span className="metric text-signal-cyan">{lvl.index + 1}</span> · {lvl.name.toLowerCase()}
              </span>
              <span className="h-[2px] w-full overflow-hidden rounded-full bg-fg/10">
                <motion.span
                  className="block h-full rounded-full bg-signal-cyan"
                  animate={{ width: `${lvl.progress * 100}%` }}
                  transition={{ duration: 0.8 }}
                />
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlain(!plain)}
            aria-pressed={plain}
            title={plain ? "Return to the full experience" : "Text-only version: no motion, canvas or audio"}
            className="inline-flex h-8 items-center whitespace-nowrap rounded-full border border-dashed border-line-strong px-3 font-mono text-[11px] text-fg-muted transition-colors hover:border-signal-cyan hover:text-signal-cyan"
          >
            <span className="sm:hidden">{plain ? "show" : "plain"}</span>
            <span className="hidden sm:inline">{plain ? "show me the show" : "skip the show"}</span>
          </button>
          <span className="xl:hidden">
            <BlueprintToggle compact />
          </span>
          <span className="hidden xl:inline">
            <BlueprintToggle />
          </span>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
            aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-fg-muted transition-colors hover:border-signal-cyan hover:text-fg"
          >
            <Search className="h-3.5 w-3.5 sm:hidden" strokeWidth={1.5} aria-hidden />
            <span className="hidden items-center gap-1 sm:inline-flex">
              <span className="kbd">{isMac ? <Command className="h-2.5 w-2.5" strokeWidth={2} /> : "Ctrl"}</span>
              <span className="kbd">K</span>
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
