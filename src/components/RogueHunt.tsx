"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { anomalies, type Anomaly } from "@/data/portfolio";
import { useApp } from "@/components/providers/AppProvider";

/**
 * A rogue packet hides somewhere on the page. Click it to quarantine it and
 * the next one appears in another section. Progress shows in Contact.
 */
export function RogueHunt() {
  const { caught, plain } = useApp();
  const next = anomalies.find((a) => !caught.includes(a.id)) ?? null;
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHost(next ? document.getElementById(next.section) : null);
  }, [next]);

  if (plain || !next || !host) return null;
  return createPortal(<RoguePacket key={next.id} anomaly={next} />, host);
}

function RoguePacket({ anomaly }: { anomaly: Anomaly }) {
  const { catchAnomaly } = useApp();
  const reduce = useReducedMotion();
  const [burst, setBurst] = useState(false);

  const onCatch = () => {
    if (burst) return;
    setBurst(true);
    window.setTimeout(() => catchAnomaly(anomaly.id), reduce ? 0 : 520);
  };

  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{
        left: `clamp(22px, ${anomaly.x}, calc(100% - 22px))`,
        top: anomaly.y,
        transform: "translate(-50%, -50%)",
      }}
    >
      <AnimatePresence>
        {!burst ? (
          <motion.button
            key="packet"
            type="button"
            onClick={onCatch}
            aria-label={`Rogue packet detected (${anomaly.signature}). Activate to quarantine it.`}
            className="group pointer-events-auto relative grid h-9 w-9 place-items-center rounded-full"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={
              reduce
                ? { opacity: 1, scale: 1 }
                : { opacity: [0.55, 1, 0.55], scale: 1, x: [0, 5, -4, 0], y: [0, -4, 3, 0] }
            }
            exit={{ opacity: 0 }}
            transition={
              reduce
                ? { duration: 0.2 }
                : {
                    opacity: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
                    x: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
                    y: { duration: 2.9, repeat: Infinity, ease: "easeInOut" },
                    scale: { duration: 0.3 },
                  }
            }
          >
            <span aria-hidden className="absolute inset-1.5 animate-pulse-ring rounded-full bg-signal-rose/40" />
            <svg aria-hidden viewBox="0 0 20 20" className="relative h-4 w-4 text-signal-rose transition-transform group-hover:scale-125">
              <rect
                x="5"
                y="5"
                width="10"
                height="10"
                rx="1.5"
                transform="rotate(45 10 10)"
                fill="currentColor"
                fillOpacity="0.18"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="10" cy="10" r="1.6" fill="currentColor" />
            </svg>
            <span className={`pointer-events-none absolute top-full mt-1 whitespace-nowrap ${parseFloat(anomaly.x) > 50 ? "right-0" : "left-0"} rounded border border-signal-rose/30 bg-canvas/90 px-1.5 py-0.5 font-mono text-[9.5px] text-signal-rose opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100`}>
              {anomaly.signature}
            </span>
          </motion.button>
        ) : (
          <motion.div key="burst" className="relative h-9 w-9" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
            {Array.from({ length: 10 }).map((_, i) => {
              const angle = (i / 10) * Math.PI * 2;
              return (
                <motion.span
                  key={i}
                  aria-hidden
                  className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-signal-rose"
                  initial={{ x: 0, y: 0, scale: 1 }}
                  animate={{ x: Math.cos(angle) * 26, y: Math.sin(angle) * 26, scale: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              );
            })}
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full border border-signal-emerald"
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
