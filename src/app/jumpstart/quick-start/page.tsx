import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OnePager, Block, Sheet } from "@/components/OnePager";

export const metadata: Metadata = {
  title: "Jumpstart Quick Start | Get Set Up in Nine Steps",
  description:
    "Nine steps, no Terminal: sign up and answer the questionnaire, install AI Jumpstart and connect the plan you already pay for, then set it up with us at Jumpstart.",
  alternates: { canonical: "/jumpstart/quick-start" },
  openGraph: {
    type: "website",
    locale: "en_SG",
    url: "https://www.mustechgroup.com/jumpstart/quick-start",
    siteName: "MusTech Group",
    title: "Jumpstart Quick Start",
    description: "Nine steps, no Terminal, from sign-up to your first day at Jumpstart.",
    images: [{ url: "/brand/Logo_Large_ClearBg.png", width: 513, height: 386, alt: "MusTech" }],
  },
};

// Decluttered on 2026-12-08: the setup steps and nothing else, one action per step, each with a picture of what to press.
// Button and email names match the product (founder-course hub/service: payments.py, delivery/messages.py,
// delivery/static/install.html; os-template dashboard GetStartedCard.tsx).

// A drawing of the button to press, in the product's own words.
const Btn = ({ children, solid = false }: { children: ReactNode; solid?: boolean }) => (
  <span
    className={`inline-flex items-center px-2.5 py-1 text-[12px] print:text-[8.5pt] print:px-[2mm] print:py-[0.8mm] font-semibold whitespace-nowrap ${
      solid ? "bg-[#077d95] text-white" : "border border-[#14181a]/25 bg-white text-[#14181a]"
    }`}
  >
    {children}
  </span>
);

// A drawing of the email that arrives, with its button.
const Mail = ({ subject, cta }: { subject: string; cta: string }) => (
  <span className="flex flex-col gap-1.5 print:gap-[1mm] bg-white border border-[#14181a]/15 px-2.5 py-2 print:px-[2mm] print:py-[1.5mm]">
    <span className="text-[12px] print:text-[8.5pt] text-[#14181a]/70">{subject}</span>
    <span>
      <Btn solid>{cta}</Btn>
    </span>
  </span>
);

type Step = { num: number; act: string; cue?: ReactNode };
type Phase = { name: string; time: string; ready: string; steps: Step[] };

const PHASES: Phase[] = [
  {
    name: "Sign up",
    time: "About 12 minutes, any device",
    ready: "Your email address, and PayNow or a card.",
    steps: [
      {
        num: 1,
        act: "Reserve your seat by PayNow or card.",
        cue: (
          <span className="flex flex-wrap gap-1.5">
            <Btn>PayNow</Btn>
            <Btn>Card</Btn>
          </span>
        ),
      },
      {
        num: 2,
        act: "Answer the questions about your business, about ten minutes.",
        cue: <Mail subject="Your AI Jumpstart questionnaire" cta="Answer the questionnaire" />,
      },
      {
        num: 3,
        act: "On your computer, open the setup email and press its button.",
        cue: <Mail subject="Your AI Jumpstart workspace is ready" cta="Install AI Jumpstart" />,
      },
    ],
  },
  {
    name: "Install",
    time: "About 15 minutes, your Mac or PC",
    ready: "Your laptop and its login password.",
    steps: [
      { num: 4, act: "Download the app, open it, and press Install.", cue: <Btn solid>Download AI Jumpstart</Btn> },
      { num: 5, act: "Back on the setup page, press the second button. Bookmark the Desk that opens.", cue: <Btn solid>Set up my workspace</Btn> },
      {
        num: 6,
        act: "On the Get started card, connect the plan you pay for.",
        cue: (
          <span className="flex flex-wrap items-center gap-1.5">
            <Btn solid>Connect your AI</Btn>
            <span className="text-[12px] print:text-[8.5pt] text-[#14181a]/70">Antigravity, Codex, or Claude Code</span>
          </span>
        ),
      },
      { num: 7, act: "Then add your phone: point its camera at the code.", cue: <Btn solid>Add your phone and iPad</Btn> },
    ],
  },
  {
    name: "At Jumpstart",
    time: "Two days, in person",
    ready: "Your laptop and charger, your price list, unpaid invoices, and the dates you must not miss.",
    steps: [
      { num: 8, act: "Day 1: add your brand, what you owe, what is owed to you, and your filing dates." },
      { num: 9, act: "Day 2: do your first real jobs, such as a quote or a payment chaser, for you to approve." },
    ],
  },
];

const NEEDS = [
  { k: "Before class", v: "About 25 minutes" },
  { k: "Computer", v: "Mac (macOS 13.5 or later) or Windows 11" },
  { k: "Plan", v: "Claude, ChatGPT, or Google AI" },
  { k: "Phone", v: "iPhone or Android" },
];

const HELP = [
  { k: "Set up my workspace did nothing?", v: "Install the downloaded app first, then press it again." },
  { k: "Setup link expired?", v: "Press Send me a new link on the setup page." },
  { k: "Closed your Desk?", v: "Open your bookmark. It keeps running." },
];

function Screen() {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <Block dark className="lg:col-span-12 lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="lg:shrink-0">
          <h1 className="font-brand font-bold tracking-[-0.03em] leading-[1.04] text-[clamp(2rem,4vw,3rem)]">
            Get set up in nine steps.
          </h1>
          <p className="mt-2 text-base text-[#fdfaf0]/80">No Terminal needed.</p>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 text-sm lg:max-w-3xl">
          {NEEDS.map((m) => (
            <div key={m.k}>
              <dt className="text-[#fdfaf0]/65">{m.k}</dt>
              <dd className="mt-0.5 font-semibold">{m.v}</dd>
            </div>
          ))}
        </dl>
      </Block>

      {PHASES.map((p) => (
        <Block key={p.name} className="lg:col-span-4">
          <div className="border-b-2 border-[#077d95] pb-3">
            <h2 className="font-brand font-bold text-2xl leading-tight text-[#14181a]">{p.name}</h2>
            <p className="mt-1 text-sm text-[#077d95] font-semibold">{p.time}</p>
          </div>
          <p className="mt-3 bg-[#f8df98]/45 px-3 py-2 text-sm leading-relaxed text-[#14181a]/85">
            <b className="text-[#14181a]">Have ready:</b> {p.ready}
          </p>

          <ol className="flex flex-col">
            {p.steps.map((st) => (
              <li key={st.num} className="grid grid-cols-[1.75rem_1fr] gap-3 py-4 border-b border-[#14181a]/10 last:border-b-0">
                <span className="inline-grid place-items-center w-7 h-7 bg-[#077d95] text-white font-brand font-bold text-sm">
                  {st.num}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-[#14181a] leading-snug pt-0.5 text-pretty">{st.act}</p>
                  {st.cue && (
                    <div aria-hidden="true" className="mt-2.5">
                      {st.cue}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

        </Block>
      ))}

      <Block label="If something goes wrong" className="lg:col-span-12">
        <dl className="grid gap-4 sm:grid-cols-3 text-sm leading-relaxed">
          {HELP.map((h) => (
            <div key={h.k}>
              <dt className="font-semibold text-[#14181a]">{h.k}</dt>
              <dd className="text-[#14181a]/80">{h.v}</dd>
            </div>
          ))}
        </dl>
      </Block>
    </div>
  );
}

function Paper() {
  return (
    <Sheet title="Get set up in nine steps.">
      <dl className="mt-[6mm] grid grid-cols-4 gap-[4mm] bg-[#fdfaf0] border border-[#14181a]/15 px-[3.5mm] py-[2.5mm]">
        {NEEDS.map((m) => (
          <div key={m.k}>
            <dt className="text-[9pt] text-[#14181a]/65">{m.k}</dt>
            <dd className="font-bold text-[10.5pt] leading-snug">{m.v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-[9mm] grid grid-cols-3 gap-[6mm]">
        {PHASES.map((p) => (
          <section key={p.name} className="flex flex-col">
            <div className="border-b-[2pt] border-[#077d95] pb-[1.8mm]">
              <p className="font-brand font-bold text-[18pt] leading-tight">{p.name}</p>
              <p className="text-[9.5pt] font-semibold text-[#077d95]">{p.time}</p>
            </div>
            <p className="mt-[2mm] bg-[#f8df98]/45 px-[2.5mm] py-[2mm] text-[9.5pt] leading-[1.35]">
              <b>Have ready:</b> {p.ready}
            </p>
            <ol className="flex flex-col">
              {p.steps.map((st) => (
                <li key={st.num} className="grid grid-cols-[7mm_1fr] gap-[2.5mm] py-[4mm] border-b border-[#14181a]/12">
                  <span className="inline-grid place-items-center w-[7mm] h-[7mm] bg-[#077d95] text-white font-brand font-bold text-[9pt]">
                    {st.num}
                  </span>
                  <div>
                    <p className="font-bold text-[11pt] leading-[1.3]">{st.act}</p>
                    {st.cue && <div className="mt-[1.8mm]">{st.cue}</div>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <div className="mt-[10mm] border-t-[2pt] border-[#077d95] pt-[3mm]">
        <p className="font-brand font-bold text-[14pt] text-[#055e70] mb-[2mm]">If something goes wrong</p>
        <dl className="grid grid-cols-3 gap-[5mm] text-[10pt] leading-[1.35]">
          {HELP.map((h) => (
            <div key={h.k}>
              <dt className="font-bold">{h.k}</dt>
              <dd>{h.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Sheet>
  );
}

export default function QuickStartPage() {
  return (
    <OnePager
      screen={<Screen />}
      sheet={<Paper />}
      pdf="/jumpstart/mustech-os-quick-start.pdf"
      other={{ href: "/jumpstart/mustech-os", label: "What you get" }}
    />
  );
}
