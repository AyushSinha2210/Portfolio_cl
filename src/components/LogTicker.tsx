import { tickerLines } from "@/data/portfolio";

/** Infinite marquee of live-looking system log lines. Pauses on hover. */
export function LogTicker() {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-8 pr-8">
      {tickerLines.map((line, i) => (
        <li key={line} className="flex items-center gap-2 whitespace-nowrap font-mono text-[11px] text-fg-subtle">
          <span
            aria-hidden
            className={i % 3 === 0 ? "h-1 w-1 rounded-full bg-signal-emerald" : "h-1 w-1 rounded-full bg-signal-cyan/70"}
          />
          {line}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className="ticker group relative z-[1] overflow-hidden border-y border-line bg-canvas/70 py-2.5 backdrop-blur-sm"
      aria-label="System log"
    >
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-canvas to-transparent" />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-canvas to-transparent" />
    </div>
  );
}
