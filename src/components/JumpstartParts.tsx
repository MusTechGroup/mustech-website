"use client";

import { useState } from "react";
import Image from "next/image";

// The three parts of MusTech OS, named on 2026-12-02 (founder-course CHANGELOG 2026.12.04), shown with the real screens
// from the 8 December tester email (sample data). Words follow that email, reworked on 2026-12-08: "AI" is said once on
// the page, in the hero, and nowhere here.
// Handbook claims: founder-course os-template AGENTS.md ("the docs portal shows the whole workspace as a read-only
// website, with search, sortable tables and diagrams ... changes still go through the inbox").

const PARTS = [
  {
    id: "desk",
    name: "Desk",
    line: "Your business on one screen: money in and out, your leads, your projects, and your tasks. Anything that needs your yes sits at the top.",
    src: "/jumpstart/os/desk.gif",
    w: 560,
    h: 373,
    alt: "The Desk with sample data: the Today screen, then Leads, with the open pipeline and the leads that need attention.",
    caption: "The Desk, moving from Today to Leads, with sample data.",
  },
  {
    id: "blueprint",
    name: "Blueprint",
    line: "Say what you want in plain words, like the plan you sketch after a meeting with a lead. Blueprint lays out the steps, which department does each one, what gets checked, and what is still missing.",
    src: "/jumpstart/os/blueprint.gif",
    w: 560,
    h: 279,
    alt: "Blueprint with sample data: a one-line request for a coffee bean quote becomes a work card.",
    caption: "Blueprint, turning one line into a plan of work.",
  },
  {
    id: "handbook",
    name: "Handbook",
    line: "Everything your organisation knows, in one place: your prices, your suppliers, your sales stages, your policies, and how each department works. Search it like your own company website. Every department works from it, so ask for a change and the work follows.",
    src: "/jumpstart/os/handbook.gif",
    w: 560,
    h: 299,
    alt: "The Handbook with sample data: the departments down the side and a business's own sales stages in a table.",
    caption: "The Handbook, showing a business's own sales stages.",
  },
] as const;

// The flow, as on the 8 December tester email's diagram, in words that do not name the tool.
const STEPS = [
  { name: "You say it", line: "In a chat, a note from your phone, or on your Desk." },
  { name: "It reads it back", line: "Names and figures quoted exactly, before anything depends on them." },
  { name: "The work gets done", line: "By the right department, checked up to three times." },
  { name: "You say yes", line: "On your Desk. Nothing goes out without your click." },
];

export default function JumpstartParts() {
  const [pick, setPick] = useState<(typeof PARTS)[number]["id"]>("desk");
  const part = PARTS.find((p) => p.id === pick) ?? PARTS[0];

  return (
    <div className="flex flex-col gap-10 sm:gap-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        <ol className="lg:col-span-5 border-t border-white/15" aria-label="The three parts">
          {PARTS.map((p) => {
            const on = p.id === pick;
            return (
              <li key={p.id} className="border-b border-white/15">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-controls="jumpstart-part-shot"
                  onClick={() => setPick(p.id)}
                  className="group w-full text-left py-5 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5cb1d]"
                >
                  <span
                    className={`flex items-center gap-3 font-brand font-bold text-[clamp(1.5rem,3.5vw,2rem)] tracking-[-0.02em] transition-colors duration-200 ${
                      on ? "text-[#efe9d8]" : "text-[#efe9d8]/45 group-hover:text-[#efe9d8]/75"
                    }`}
                  >
                    {p.name}
                    {on && <span aria-hidden className="h-2.5 w-2.5 bg-[#f5cb1d]" />}
                  </span>
                  <span className={`mt-1.5 block text-sm sm:text-base leading-relaxed max-w-[44ch] ${on ? "text-[#efe9d8]/80" : "text-[#efe9d8]/55"}`}>
                    {p.line}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <figure id="jumpstart-part-shot" className="lg:col-span-7 m-0 rounded-[18px] bg-[#F2F3F5] p-2 sm:p-2.5" aria-live="polite">
          <Image
            key={part.id}
            src={part.src}
            width={part.w}
            height={part.h}
            alt={part.alt}
            unoptimized
            className="js-swap w-full h-auto rounded-[10px]"
          />
          <figcaption className="px-1.5 pt-2.5 pb-0.5 text-[13px] text-[#535A68]">{part.caption}</figcaption>
        </figure>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px border border-white/15 bg-white/15" aria-label="How a piece of work moves">
        {STEPS.map((s, i) => (
          <li key={s.name} className="bg-[#0b0b0a] p-5 sm:p-6 flex flex-col gap-2">
            <span className="font-brand font-bold text-sm tracking-[0.2em] text-[#f5cb1d]">0{i + 1}</span>
            <span className="font-brand font-bold text-lg sm:text-xl text-[#efe9d8]">{s.name}</span>
            <span className="text-sm leading-relaxed text-[#efe9d8]/75">{s.line}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
