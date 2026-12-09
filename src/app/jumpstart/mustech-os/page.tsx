/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { OnePager, Block, Sheet, SheetPart } from "@/components/OnePager";
import Cycler from "@/components/Cycler";
import { JOBS } from "@/components/mustech-os-jobs";

export const metadata: Metadata = {
  title: "MusTech OS | Departments That Run Your Business, With You in Charge",
  description:
    "Jumpstart sets up MusTech OS on your own computer: departments fitted to your business, for customer replies, receipts, quotes, chasers, a website, and a morning standup. Nothing leaves without your yes.",
  alternates: { canonical: "/jumpstart/mustech-os" },
  openGraph: {
    type: "website",
    locale: "en_SG",
    url: "https://www.mustechgroup.com/jumpstart/mustech-os",
    siteName: "MusTech Group",
    title: "MusTech OS | Departments That Run Your Business, With You in Charge",
    description:
      "An organisation on your own computer, built around your business. Its departments draft, chase, and remind; you say yes on your Desk.",
    images: [{ url: "/brand/Logo_Large_ClearBg.png", width: 513, height: 386, alt: "MusTech" }],
  },
};

// Decluttered on 2026-12-08 ("word vomit"): one standfirst, the three parts as real screens, the jobs, the standup, and
// three promises. Every line is cut down from copy already checked against the product (JUMPSTART_REVIEW_2026-12-08.md).
const STANDFIRST =
  "Departments fitted to your business, set up with you at Jumpstart, and run on your own computer.";

const RUNS_WITH = "Antigravity, Codex, or Claude Code";

// The three parts, with the real screens (sample data). Lines are cut from JumpstartParts.tsx.
const PARTS = [
  {
    name: "Desk",
    line: "Your business on one screen, with what needs your yes at the top.",
    src: "/jumpstart/os/desk.mp4",
    poster: "/jumpstart/os/desk.jpg",
    alt: "The Desk with sample data: Today, then Leads, then Money.",
  },
  {
    name: "Blueprint",
    line: "One plain line becomes a plan of work: the steps and what is still missing.",
    src: "/jumpstart/os/blueprint.mp4",
    poster: "/jumpstart/os/blueprint.jpg",
    alt: "Blueprint with sample data: a one-line request becomes a work card.",
  },
  {
    name: "Handbook",
    line: "Everything your organisation knows, from prices to policies, searchable like a website.",
    src: "/jumpstart/os/handbook.mp4",
    poster: "/jumpstart/os/handbook.jpg",
    alt: "The Handbook with sample data: the departments, a quick search for a word across every document, that word found in the sales stages, and the sales pipeline in dark mode.",
  },
];

// A sample morning standup. Plain tags in place of the product's own words (Red, Decide).
const REPORT = [
  { tag: "Urgent", c: "bg-[#a8432f]/15 text-[#7a2f20]", t: "Invoice to Kopi Lab is 14 days late. A chaser is drafted: send it?" },
  { tag: "Your yes", c: "bg-[#f8df98] text-[#5c3d00]", t: "Quote for the Tan wedding order is ready. Approve and send?" },
  { tag: "Question", c: "bg-[#077d95]/12 text-[#065f72]", t: "When is your last order date before the holiday?" },
  { tag: "Done", c: "bg-[#14181a]/8 text-[#14181a]/75", t: "3 receipts logged with GST; 2 missed-call replies drafted." },
];

const PROMISES = [
  { b: "Nothing leaves without your yes.", t: "Every message waits for you on your Desk." },
  { b: "Your records stay on your computer.", t: "They never go to MusTech." },
  { b: "Nothing is made up.", t: "A missing fact is asked for." },
];

function Screen() {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <Block dark className="lg:col-span-12 lg:flex-row lg:items-end lg:justify-between gap-6">
        <h1 className="font-brand font-bold tracking-[-0.03em] leading-[1.04] text-[clamp(2.2rem,4.4vw,3.25rem)] max-w-2xl text-balance">
          An organisation for your business, with you in charge.
        </h1>
        <div className="max-w-sm">
          <p className="text-base leading-relaxed text-[#fdfaf0]/85">{STANDFIRST}</p>
          <p className="mt-3 text-sm text-[#fdfaf0]/70">
            Runs with <span className="font-semibold text-[#fdfaf0]">{RUNS_WITH}</span>
          </p>
        </div>
      </Block>

      <Block label="What you see" className="lg:col-span-12">
        <div className="grid gap-6 md:grid-cols-3">
          {PARTS.map((p) => (
            <figure key={p.name} className="flex flex-col gap-3">
              <div className="aspect-[16/10] border border-[#14181a]/12 bg-white overflow-hidden">
                <video
                  src={p.src}
                  poster={p.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={p.alt}
                  className="w-full h-full object-cover object-top motion-reduce:hidden"
                />
                <img src={p.poster} alt={p.alt} className="hidden motion-reduce:block w-full h-full object-cover object-top" />
              </div>
              <figcaption>
                <span className="block font-brand font-bold text-xl text-[#14181a]">{p.name}</span>
                <span className="block mt-1 text-sm leading-relaxed text-[#14181a]/80 text-pretty">{p.line}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Block>

      <Block label="What it does for you" className="lg:col-span-7">
        <Cycler
          label="What it does for you"
          tabs={JOBS.map((j) => j.tab)}
          items={JOBS.map((j) => (
            <div key={j.id}>
              <p className="font-brand font-bold text-xl sm:text-2xl leading-snug text-[#14181a] text-balance">{j.label}</p>
              <dl className="mt-4 flex flex-col gap-2.5 text-sm">
                {j.lines.map((l) => (
                  <div key={l.k} className="grid grid-cols-[8.5rem_1fr] gap-3 items-baseline">
                    <dt className="font-semibold text-[#077d95]">{l.k}</dt>
                    <dd className="text-[#14181a]/85 leading-relaxed">{l.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        />
      </Block>

      <Block label="Your morning standup" className="lg:col-span-5">
        <p className="text-sm text-[#14181a]/80 mb-3">By email and on your Desk, in your own brand colours.</p>
        <ul className="flex flex-col gap-2.5 bg-[#fdfaf0] border border-[#14181a]/12 p-4">
          {REPORT.map((r) => (
            <li key={r.t} className="grid grid-cols-[4.75rem_1fr] gap-3 items-baseline text-sm">
              <span className={`justify-self-start px-1.5 py-0.5 text-[11px] font-bold ${r.c}`}>{r.tag}</span>
              <span className="leading-snug">{r.t}</span>
            </li>
          ))}
        </ul>
      </Block>

      <section className="lg:col-span-12 grid gap-4 sm:grid-cols-3 border-y-2 border-[#077d95] py-5 px-1">
        {PROMISES.map((p) => (
          <p key={p.b} className="text-sm leading-relaxed text-[#14181a]/80">
            <b className="block font-brand text-lg text-[#14181a]">{p.b}</b>
            {p.t}
          </p>
        ))}
      </section>
    </div>
  );
}

function Paper() {
  return (
    <Sheet title="An organisation for your business, with you in charge.">
      <p className="mt-[5mm] text-[12.5pt] leading-[1.4]">
        {STANDFIRST} Runs with <b>{RUNS_WITH}</b>.
      </p>

      <div className="mt-[7mm] grid grid-cols-3 gap-[5mm]">
        {PARTS.map((p) => (
          <figure key={p.name}>
            <div className="aspect-[16/10] overflow-hidden border border-[#14181a]/20 bg-white">
              <img src={p.poster} alt={p.alt} className="w-full h-full object-cover object-top" />
            </div>
            <figcaption className="mt-[2mm]">
              <span className="block font-brand font-bold text-[15pt] text-[#055e70] leading-none">{p.name}</span>
              <span className="block mt-[1.2mm] text-[10pt] leading-[1.35]">{p.line}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-[9mm] grid grid-cols-[1.1fr_1fr] gap-[7mm]">
        <SheetPart label="What it does for you">
          <ol className="border-t border-[#14181a]/20">
            {JOBS.map((j) => (
              <li key={j.id} className="py-[3mm] border-b border-[#14181a]/12">
                <p className="text-[11pt] leading-[1.3]">
                  <b className="text-[#077d95]">{j.tab}.</b> {j.label}
                </p>
                <p className="mt-[0.8mm] text-[9pt] text-[#14181a]/70">{j.lines.map((l) => l.k).join(" · ")}</p>
              </li>
            ))}
          </ol>
        </SheetPart>

        <SheetPart label="Your morning standup">
          <p className="text-[10pt] mb-[2mm] text-[#14181a]/80">By email and on your Desk, in your own brand colours.</p>
          <ul className="bg-[#fdfaf0] border border-[#14181a]/15 px-[3mm] py-[3mm] flex flex-col gap-[2.5mm]">
            {REPORT.map((r) => (
              <li key={r.t} className="grid grid-cols-[17mm_1fr] gap-[2mm] items-baseline text-[10pt] leading-[1.3]">
                <span className={`justify-self-start px-[1mm] text-[8pt] font-bold ${r.c}`}>{r.tag}</span>
                <span>{r.t}</span>
              </li>
            ))}
          </ul>
        </SheetPart>
      </div>

      <div className="mt-[10mm] grid grid-cols-3 gap-[5mm] border-y-[2pt] border-[#077d95] py-[4mm]">
        {PROMISES.map((p) => (
          <p key={p.b} className="text-[10pt] leading-[1.35]">
            <b className="block font-brand text-[12.5pt]">{p.b}</b>
            {p.t}
          </p>
        ))}
      </div>

      <p className="mt-[5mm] text-[10pt]">See a request play out: mustechgroup.com/jumpstart/how-it-works</p>
    </Sheet>
  );
}

export default function MustechOsPage() {
  return (
    <OnePager
      screen={<Screen />}
      sheet={<Paper />}
      pdf="/jumpstart/mustech-os-one-pager.pdf"
      other={{ href: "/jumpstart/quick-start", label: "Next: the quick start" }}
    />
  );
}
