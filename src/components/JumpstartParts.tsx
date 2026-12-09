"use client";

import { useEffect, useRef, useState } from "react";

// The three parts of MusTech OS, named on 2026-12-02 (founder-course CHANGELOG 2026.12.04), shown with the real screens
// recorded at 2x from the Jumpstart demo (Lantern Lane Studio, an invented design studio; founder-course synth p2),
// 9 December 2026. Never a food business on Jumpstart (founder, 9 December 2026: food is TaraBase's).
// Recording: scratchpad cap/record.mjs and make.sh. The Desk shows the Antigravity label, as for an Antigravity user. Words follow that email, reworked on 2026-12-08: "AI" is said once on
// the page, in the hero, and nowhere here.
// Handbook re-recorded 9 December 2026 with the upgraded Handbook (founder-course b7e7ffd: quick search, find in the page,
// pins and recent, dark mode).
// Handbook claims: founder-course os-template AGENTS.md ("the docs portal shows the whole workspace as a read-only
// website, with search, sortable tables and diagrams ... changes still go through the inbox").

const PARTS = [
  {
    id: "desk",
    name: "Desk",
    line: "Your business on one screen: money in and out, your leads, your projects, and your tasks. Anything that needs your yes sits at the top.",
    src: "/jumpstart/os/desk.mp4",
    poster: "/jumpstart/os/desk.jpg",
    alt: "The Desk with sample data: Today with the week and what waits for a yes, then Leads, then Money.",
    caption: "The Desk: Today, Leads, and Money, with sample data.",
  },
  {
    id: "blueprint",
    name: "Blueprint",
    line: "Say what you want in plain words, like the plan you sketch after a meeting with a lead. Blueprint lays out the steps, which department does each one, what gets checked, and what is still missing.",
    src: "/jumpstart/os/blueprint.mp4",
    poster: "/jumpstart/os/blueprint.jpg",
    alt: "Blueprint with sample data: a one-line request for a website proposal becomes a work card with the department, the steps, the checks, and what is missing.",
    caption: "Blueprint, turning one line into a plan of work.",
  },
  {
    id: "handbook",
    name: "Handbook",
    line: "Everything your organisation knows, in one place: your prices, your suppliers, your sales stages, your policies, and how each department works. Search it like your own company website. Every department works from it, so ask for a change and the work follows.",
    src: "/jumpstart/os/handbook.mp4",
    poster: "/jumpstart/os/handbook.jpg",
    alt: "The Handbook with sample data: the organisation's departments, then a quick search for a word across every document, then that word found in the sales stages, then the sales pipeline in dark mode.",
    caption: "The Handbook: quick search, find in the page, and dark mode, with sample data.",
  },
] as const;

// Sharp, short, silent loops. With reduced motion the poster still is shown and nothing plays.
function PartVideo({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.pause();
    else v.play().catch(() => {});
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={alt}
      className="js-swap block w-full h-auto aspect-[16/10] rounded-[10px] bg-white"
    />
  );
}

export default function JumpstartParts() {
  const [pick, setPick] = useState<(typeof PARTS)[number]["id"]>("desk");
  const part = PARTS.find((p) => p.id === pick) ?? PARTS[0];

  // Big titles only; the selected part's paragraph opens under its title (founder, 2026-12-08). Desk is open first.
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
      <ol className="lg:col-span-5 border-t border-white/15" aria-label="The three parts">
        {PARTS.map((p) => {
          const on = p.id === pick;
          return (
            <li key={p.id} className="border-b border-white/15">
              <button
                type="button"
                aria-expanded={on}
                aria-controls={`jumpstart-part-${p.id}`}
                onClick={() => setPick(p.id)}
                className="group w-full text-left py-4 sm:py-5 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5cb1d]"
              >
                <span
                  className={`flex items-center gap-4 font-brand font-bold text-[clamp(2.25rem,min(5vw,7.5svh),3.75rem)] leading-[1.02] tracking-[-0.03em] transition-colors duration-200 ${
                    on ? "text-[#efe9d8]" : "text-[#efe9d8]/35 group-hover:text-[#efe9d8]/70"
                  }`}
                >
                  {p.name}
                  {on && <span aria-hidden className="h-3 w-3 bg-[#f5cb1d]" />}
                </span>
              </button>
              <div
                id={`jumpstart-part-${p.id}`}
                className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{ gridTemplateRows: on ? "1fr" : "0fr" }}
              >
                <p className={`overflow-hidden text-sm sm:text-base leading-relaxed max-w-[44ch] text-[#efe9d8]/80 ${on ? "pb-5" : ""}`} aria-hidden={!on}>
                  {p.line}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <figure id="jumpstart-part-shot" className="lg:col-span-7 short:w-full short:max-w-[calc((100svh-260px)*1.6)] short:justify-self-end m-0 rounded-[18px] bg-[#F2F3F5] p-2 sm:p-2.5" aria-live="polite">
        <PartVideo key={part.id} src={part.src} poster={part.poster} alt={part.alt} />
        <figcaption className="px-1.5 pt-2.5 pb-0.5 text-[13px] text-[#535A68]">{part.caption}</figcaption>
      </figure>
    </div>
  );
}
