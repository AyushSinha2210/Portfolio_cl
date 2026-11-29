import type { Metadata, Viewport } from "next";
import { Delicious_Handrawn, Instrument_Serif, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { profile } from "@/data/portfolio";
import "./globals.css";

const body = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const hand = Delicious_Handrawn({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-hand",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${profile.name} · Distributed Systems, Agentic AI & Security Tooling`,
  description: profile.summary,
  authors: [{ name: profile.name, url: profile.socials[0].url }],
  openGraph: {
    title: profile.name,
    description: profile.role,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0E0E10",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: restores Blueprint / plain preferences and decides
 * whether the boot sequence plays (once per session, never with reduced motion).
 * A fallback timer guarantees the page is revealed even if hydration fails.
 */
const bootstrap = `try{var d=document.documentElement;var v=localStorage.getItem("as.vibe");d.dataset.vibe=/^(riso|midnight|synthwave|phosphor|ember|root)$/.test(v||"")?v:"riso";var c=localStorage.getItem("as.crt")==="off"?"off":"on";d.dataset.crtPref=c;d.dataset.crt=d.dataset.vibe==="phosphor"&&c==="on"?"on":"off";d.dataset.grain=localStorage.getItem("as.grain")==="off"?"off":"on";d.dataset.blueprint=localStorage.getItem("as.blueprint")==="on"?"on":"off";var p=localStorage.getItem("as.plain")==="on";d.dataset.plain=p?"on":"off";var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(!p&&!r&&!sessionStorage.getItem("as.booted")){d.dataset.boot="pending";setTimeout(function(){if(d.dataset.boot==="pending"){d.dataset.boot="done";window.dispatchEvent(new Event("as:boot-done"))}},5000)}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable} ${hand.variable}`} data-blueprint="off" data-vibe="riso" data-grain="on" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
