"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useExample } from "@/components/JumpstartExamples";
import { STANDUPS, type Example, type StandupItem } from "@/lib/jumpstartExamples";
import { clamp01, reducedMotion } from "@/lib/motion";

// A scripted mock of the two surfaces a founder uses each morning: the Desk on a laptop and the email on a phone.
// The layouts follow the real workspace (the Desk and the morning email), filled with the invented business.
// One clock drives both devices.

const LOOP = 14500;
const LAPTOP = { w: 580, h: 380 };
const PHONE = { w: 214, h: 440 };
const GAP = 48;

// Ink for the morning email, as in the real one.
const INK = "#1c1917";
const BODY = "#332f2b";
const MUTED = "#736b63";

interface Ask {
  id: string;
  item: StandupItem;
}

/** Remounts on every switch, so the loop restarts for the new business. */
export default function JumpstartDevices() {
  const { example } = useExample();
  return <Stage key={example.id} example={example} items={STANDUPS[example.id]} />;
}

function typed(t: number, start: number, per: number, text: string) {
  return text.slice(0, Math.max(0, Math.min(text.length, Math.floor((t - start) / per))));
}

function Stage({ example, items }: { example: Example; items: StandupItem[] }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [t, setT] = useState(0);
  const [avail, setAvail] = useState(0);
  const [screen, setScreen] = useState<"Desk" | "Email">("Desk");
  const [live, setLive] = useState(false);
  const still = useRef(false);

  const asks: Ask[] = items
    .filter((it) => it.kind !== "notify")
    .map((item, i) => ({ id: `${item.kind === "decide" ? "D" : "I"}-00${21 + i}`, item }));
  const done = items.filter((it) => it.kind === "notify");
  const first = asks[0];

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    still.current = reducedMotion();
    // Deferred, so the first paint matches the static HTML before the phone layout is picked.
    const init = window.setTimeout(() => {
      if (window.innerWidth < 640) setScreen("Email");
      if (still.current) setT(11500);
    }, 0);
    const ro = new ResizeObserver(([e]) => setAvail(e.contentRect.width));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting && !still.current), { threshold: 0.25 });
    io.observe(el);
    return () => {
      window.clearTimeout(init);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!live) return;
    const t0 = performance.now();
    const id = window.setInterval(() => setT((performance.now() - t0) % LOOP), 50);
    return () => window.clearInterval(id);
  }, [live]);

  const both = avail >= LAPTOP.w + GAP + PHONE.w - 40;
  const fullW = LAPTOP.w + GAP + PHONE.w;

  // The script.
  // MR-01: nothing reads the founder's mailbox, so the answer is given on the Desk, never by email reply.
  const sentAt = 6900;
  const answered = t >= sentAt;
  const note = example.capture;
  const noteText = typed(t, 8000, 50, note);
  const capturedAt = 8000 + note.length * 50 + 500;
  const captured = t >= capturedAt;
  const open = asks.length - (answered ? 1 : 0);
  const redOpen = asks.some((a) => a.item.red) && !(answered && first.item.red);
  const phoneScroll = t < 1200 ? 0 : t < 7000 ? 0.62 : 0;
  const laptopScroll = t < 1200 ? 0 : t < 7200 ? 0.3 : 1;
  const tapAnswer = t > sentAt - 350 && t < sentAt + 250;
  const tapLaptop = t > capturedAt - 450 && t < capturedAt + 150;

  const laptop = (
    <Laptop
      example={example}
      asks={asks}
      done={done}
      open={open}
      redOpen={redOpen}
      answeredId={answered ? first.id : null}
      scroll={laptopScroll}
      noteText={noteText}
      captured={captured}
      tap={tapLaptop}
      tapAnswer={tapAnswer}
    />
  );
  const phone = (
    <Phone
      example={example}
      asks={asks}
      done={done}
      open={open}
      redOpen={redOpen}
      answeredId={null}
      scroll={phoneScroll}
    />
  );

  const scaled = (w: number, h: number, node: ReactNode) => {
    // Alone on a narrow screen the phone grows to fill the width, so its small print can be read.
    const k = avail ? Math.min(!both && w === PHONE.w ? 1.45 : 1, avail / (both ? fullW : w)) : 1;
    return (
      <div style={{ width: w * k, height: h * k }} className="relative shrink-0">
        <div style={{ width: w, height: h, transform: `scale(${k})`, transformOrigin: "top left" }}>{node}</div>
      </div>
    );
  };

  return (
    <div ref={rootRef}>
      {!both && (
        <div role="group" aria-label="Pick a device" className="mb-4 inline-flex border border-white/25 bg-[#0b0b0a] p-1 gap-1">
          {(["Desk", "Email"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={screen === s}
              onClick={() => setScreen(s)}
              className={`px-5 min-h-[44px] text-xs font-bold uppercase tracking-wider transition-colors ${
                screen === s ? "bg-[#f5cb1d] text-[#111]" : "text-[#efe9d8] hover:text-[#f5cb1d]"
              }`}
            >
              {s === "Desk" ? "Laptop" : "Phone"}
            </button>
          ))}
        </div>
      )}
      <div className="js-swap flex items-end justify-center gap-12" aria-hidden="true">
        {(both || screen === "Desk") && scaled(LAPTOP.w, LAPTOP.h, laptop)}
        {(both || screen === "Email") && scaled(PHONE.w, PHONE.h, phone)}
      </div>
      <p className="sr-only">
        A mock of the Desk on a laptop and the morning stand-up email on a phone. {asks.length} items need the founder. The founder answers on the Desk, and replies to the email are not read.
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- devices */

function Scroller({ children, scroll }: { children: ReactNode; scroll: number }) {
  const view = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const [max, setMax] = useState(0);
  useEffect(() => {
    const m = () => setMax(Math.max(0, (inner.current?.scrollHeight ?? 0) - (view.current?.clientHeight ?? 0)));
    m();
    const ro = new ResizeObserver(m);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={view} className="overflow-hidden h-full">
      <div
        ref={inner}
        style={{ transform: `translateY(${-max * clamp01(scroll)}px)`, transition: "transform 2200ms cubic-bezier(0.45, 0, 0.2, 1)" }}
      >
        {children}
      </div>
    </div>
  );
}

function Tap({ on, className }: { on: boolean; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute h-7 w-7 rounded-full border-2 border-[#f5cb1d] bg-[#f5cb1d]/40 transition-all duration-200 ${on ? "scale-100 opacity-100" : "scale-50 opacity-0"} ${className}`}
    />
  );
}

interface DeviceProps {
  example: Example;
  asks: Ask[];
  open: number;
  redOpen: boolean;
  answeredId: string | null;
  scroll: number;
}

// The laptop follows the Desk as it ships (founder-course os-template/dashboard/DESIGN.md, 8 December 2026): Standard
// Light, a pearl ground with white sheets, a floating pill dock on top, a dark folder-cap card for cash, and plain names
// instead of ids. Founder's pick on 2026-12-08: concept A, the Desk as it ships.
const D = {
  ground: "#F2F3F5",
  sheet: "#FFFFFF",
  well: "#F6F7F9",
  inv: "#111318",
  cap: "#161A22",
  capMute: "#A2AAB8",
  line: "rgba(15,23,42,0.07)",
  strong: "rgba(15,23,42,0.16)",
  t1: "#111318",
  t2: "#535A68",
  t3: "#68707F",
  acc: "#1F4B8F",
  cool: "#9CB6DD",
  warm: "#C97D55",
  red: "#B3261E",
};
const DOCK = ["Today", "Projects", "Money", "Leads", "Tasks", "Decides"];

// Invented figures for the invented businesses, so the right-hand column reads like a working week.
const PULSE: Record<
  string,
  { company: string; focus: string; goal: string; daysLeft: number; cover: string; cash: string; projects: { name: string; stages: ("d" | "a" | "w" | "o")[] }[] }
> = {
  contractor: {
    company: "Roslan Renovation",
    focus: "Finish the Bishan flat",
    goal: "Three handovers by 31 December",
    daysLeft: 22,
    cover: "2.6 months",
    cash: "S$18,420 in the bank, from your money log",
    projects: [
      { name: "Bishan flat", stages: ["d", "d", "w", "o"] },
      { name: "Mrs Tan", stages: ["d", "d", "d", "a"] },
    ],
  },
  agency: {
    company: "Hakim Studio",
    focus: "Deliver the fitness studio launch video",
    goal: "Two new retainers by 31 January",
    daysLeft: 53,
    cover: "3.1 months",
    cash: "S$24,960 in the bank, from your money log",
    projects: [
      { name: "Studio launch video", stages: ["d", "a", "o", "o"] },
      { name: "Clinic retainer", stages: ["d", "d", "d", "a"] },
    ],
  },
  coach: {
    company: "Daniel Coaching",
    focus: "Open the January intake",
    goal: "The intake full by 5 January",
    daysLeft: 27,
    cover: "4.4 months",
    cash: "S$11,380 in the bank, from your money log",
    projects: [
      { name: "Coaching app", stages: ["d", "d", "w", "o"] },
      { name: "January intake", stages: ["d", "a", "o", "o"] },
    ],
  },
};

function initials(name: string) {
  return name
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

function Laptop({
  example,
  asks,
  done,
  open,
  redOpen,
  answeredId,
  scroll,
  noteText,
  captured,
  tap,
  tapAnswer,
}: DeviceProps & { done: StandupItem[]; noteText: string; captured: boolean; tap: boolean; tapAnswer: boolean }) {
  const pulse = PULSE[example.id] ?? PULSE.contractor;
  const pill = "rounded-full border px-2 py-[3px] text-[8.5px]";
  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0 rounded-t-[16px] bg-[#16150f] p-[8px] ring-1 ring-white/15">
        <div className="relative h-full overflow-hidden rounded-[8px] flex flex-col" style={{ background: D.ground, color: D.t1, fontFamily: "var(--font-sans, system-ui), sans-serif" }}>
          {/* Top bar: the wordmark on the ground, the pill dock, and the theme switch with the Handbook link */}
          <div className="flex items-center gap-2 px-3 pt-2.5 pb-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-bold">
              <span className="h-[18px] w-[18px] rounded-full grid place-items-center text-[7.5px] font-bold text-white" style={{ background: D.inv }}>
                {initials(pulse.company)}
              </span>
              Desk
            </span>
            <span className="ml-1.5 flex gap-[3px]">
              {DOCK.map((d, i) => (
                <span
                  key={d}
                  className={pill}
                  style={i === 0 ? { background: D.inv, color: "#fff", borderColor: "transparent" } : { background: D.sheet, borderColor: D.line, color: D.t2 }}
                >
                  {d}
                </span>
              ))}
            </span>
            <span className="ml-auto flex gap-[3px]">
              <span className={pill} style={{ background: D.sheet, borderColor: D.line, color: D.t2 }}>Light | Dark</span>
              <span className={pill} style={{ background: D.sheet, borderColor: D.line, color: D.t2 }}>Handbook</span>
            </span>
          </div>

          <div className="flex-1 min-h-0">
            <Scroller scroll={scroll}>
              <div className="px-3 pb-3 grid grid-cols-[1.5fr_1fr] gap-2 text-[10px]">
                <div className="col-span-2 flex items-baseline gap-2 pt-0.5">
                  <span className="text-[17px] font-semibold tracking-[-0.03em]">Today</span>
                  <span className="text-[9px]" style={{ color: D.t2 }}>
                    {open} {open === 1 ? "waits" : "wait"} for your yes
                  </span>
                </div>

                {redOpen && (
                  <div className="col-span-2 flex items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[9px]" style={{ background: D.sheet, borderColor: D.line }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: D.red }} />
                    One item is overdue. It is first below.
                  </div>
                )}

                {/* Left: what waits for the founder, then a note */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="rounded-[14px] border px-2.5 py-2" style={{ background: D.sheet, borderColor: D.line }}>
                    <p className="text-[10px] font-semibold mb-1">Waiting for you</p>
                    {asks.map((a, n) => {
                      const ok = answeredId === a.id;
                      return (
                        <div key={a.id} className="relative py-1.5" style={n ? { borderTop: `1px solid ${D.line}` } : undefined}>
                          <p className="text-[8px] mb-0.5" style={{ color: a.item.red && !ok ? D.red : D.t3 }}>
                            {a.item.red && !ok ? a.item.red : a.item.dept}
                          </p>
                          <p className="text-[9.5px] leading-snug">{a.item.text}</p>
                          {ok ? (
                            <p className="mt-1 text-[8.5px] font-semibold" style={{ color: D.acc }}>
                              Answered. Logged in your decisions.
                            </p>
                          ) : (
                            <div className="mt-1 flex gap-1">
                              {a.item.actions?.map((o, i) => (
                                <span
                                  key={o}
                                  className="rounded-full border px-2 py-[2px] text-[8px]"
                                  style={i === 0 ? { background: D.inv, color: "#fff", borderColor: "transparent" } : { borderColor: D.strong, color: D.t1 }}
                                >
                                  {o}
                                </span>
                              ))}
                            </div>
                          )}
                          {a.id === asks[0]?.id && <Tap on={tapAnswer} className="left-1 bottom-0" />}
                        </div>
                      );
                    })}
                  </div>

                  <div className="relative rounded-[14px] border px-2.5 py-2" style={{ background: D.sheet, borderColor: D.line }}>
                    <p className="text-[10px] font-semibold">Write a note</p>
                    <div className="mt-1 min-h-[26px] rounded-[10px] border px-2 py-1.5 text-[9px]" style={{ borderColor: D.strong, color: noteText && !captured ? D.t1 : D.t3 }}>
                      {captured ? "Say it the way you would tell a colleague" : noteText || "Say it the way you would tell a colleague"}
                      {!captured && noteText && <span className="inline-block w-[1px] h-3 align-middle bg-black animate-pulse" />}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="rounded-full px-2.5 py-[3px] text-[8.5px] font-semibold text-white" style={{ background: D.inv }}>
                        Save note
                      </span>
                      {captured && (
                        <span className="text-[8.5px]" style={{ color: D.acc }}>
                          Saved. Names and figures will be read back to you.
                        </span>
                      )}
                    </div>
                    <Tap on={tap} className="left-3 bottom-0.5" />
                  </div>
                </div>

                {/* Right: cash, projects, and what was done without the founder */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="rounded-[16px] px-1 pb-1 pt-1.5" style={{ background: D.cap }}>
                    <div className="flex justify-between px-1.5 pb-1.5 text-[9px] font-semibold text-[#F5F7FA]">
                      Cash cover <span className="font-normal" style={{ color: D.capMute }}>This month</span>
                    </div>
                    <div className="rounded-[12px] px-2 py-1.5" style={{ background: D.sheet }}>
                      <p className="text-[18px] font-semibold tracking-[-0.03em] tabular-nums leading-tight">{pulse.cover}</p>
                      <p className="text-[8px]" style={{ color: D.t2 }}>{pulse.cash}</p>
                      <div
                        className="relative mt-1.5 h-[7px] rounded-full overflow-hidden border"
                        style={{ borderColor: D.strong, background: `repeating-linear-gradient(45deg, ${D.cool} 0 2px, transparent 2px 5px)` }}
                      >
                        <span className="absolute inset-y-0 left-0 w-[64%] rounded-full" style={{ background: D.acc }} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[14px] border px-2.5 py-2" style={{ background: D.sheet, borderColor: D.line }}>
                    <p className="text-[10px] font-semibold mb-1">Projects moving now</p>
                    {pulse.projects.map((pr) => (
                      <div key={pr.name} className="mt-1 flex items-center gap-1.5 text-[8.5px]">
                        <span className="w-[62px] shrink-0 truncate">{pr.name}</span>
                        <span className="flex-1 flex gap-[2px]">
                          {pr.stages.map((st, i) => (
                            <span
                              key={i}
                              className="flex-1 h-[6px] rounded-full border"
                              style={
                                st === "d"
                                  ? { background: D.acc, borderColor: "transparent" }
                                  : st === "a"
                                    ? { background: D.cool, borderColor: "transparent" }
                                    : st === "w"
                                      ? { background: D.warm, borderColor: "transparent" }
                                      : { background: D.well, borderColor: D.line }
                              }
                            />
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-[14px] border px-2.5 py-2" style={{ background: D.sheet, borderColor: D.line }}>
                    <p className="text-[10px] font-semibold mb-0.5">Done without you</p>
                    {done.slice(0, 3).map((d, i) => (
                      <p key={d.text} className="py-[3px] text-[8.5px] leading-snug" style={{ color: D.t2, borderTop: i ? `1px solid ${D.line}` : undefined }}>
                        {d.text.replace(/ Nothing to do\.$/, "")}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </Scroller>
          </div>
        </div>
      </div>
      <div className="h-[14px] -mx-3 rounded-b-[14px] bg-gradient-to-b from-[#3d3c34] to-[#1c1b16] shadow-[0_24px_40px_-12px_rgba(0,0,0,0.8)] flex justify-center">
        <span className="h-[4px] w-[70px] rounded-b-md bg-[#0e0e0a]" />
      </div>
    </div>
  );
}

// The phone follows the real morning email (founder-course os-template/tools/hq.py, render_standup_html, December 2026):
// a dark header with the company mark and "Daily Executive Briefing.", the focus and goal, a row of counts, then
// Urgent red alerts, Decisions required, Inputs required, and Autonomous operations. It takes the business's brand.
function Phone({
  example,
  asks,
  done,
  redOpen,
  answeredId,
  scroll,
}: DeviceProps & { done: StandupItem[] }) {
  const pulse = PULSE[example.id] ?? PULSE.contractor;
  const B = example.brand;
  const reds = asks.filter((a) => a.item.red && a.id !== answeredId);
  const decides = asks.filter((a) => !a.item.red && a.item.kind === "decide" && a.id !== answeredId);
  const inputs = asks.filter((a) => !a.item.red && a.item.kind === "input");
  const WARM = "#e9e2d3";
  const cell = (n: number, label: string, hot = false) => (
    <div className="flex-1 text-center py-1.5 border-r last:border-r-0" style={{ borderColor: WARM, background: hot ? "#fee2e2" : "#faf8f2" }}>
      <div className="font-brand text-[14px] font-bold leading-none" style={{ color: hot ? "#991b1b" : B.accent }}>
        {n}
      </div>
      <div className="mt-0.5 text-[5.5px] font-bold uppercase tracking-[0.08em]" style={{ color: hot ? "#991b1b" : MUTED }}>
        {label}
      </div>
    </div>
  );
  const heading = (label: string, n: number, colour: string) => (
    <p className="pt-1 pb-1 border-b-[1.5px] text-[6.5px] font-bold uppercase tracking-[0.12em]" style={{ borderColor: colour, color: colour }}>
      {label} <span className="font-normal" style={{ color: MUTED }}>({n})</span>
    </p>
  );
  const card = (a: Ask) => (
    <div key={a.id} className="border bg-white" style={{ borderColor: WARM }}>
      <div className="px-2 py-1 flex items-center gap-1.5 border-b" style={{ borderColor: "#f0ebe1", background: "#faf9f6" }}>
        <span className="font-mono text-[6.5px] font-bold text-white px-1 py-[1px] shrink-0" style={{ background: INK }}>
          {a.id}
        </span>
        <span className="text-[6.5px] font-bold uppercase tracking-[0.08em] truncate" style={{ color: B.accent }}>
          {a.item.dept}
        </span>
      </div>
      <p className="px-2 py-1.5 text-[8.5px] font-semibold leading-snug" style={{ color: INK }}>
        {a.item.text}
      </p>
      <p className="px-2 py-1 border-t text-[6.5px] leading-snug" style={{ borderColor: "#f0ebe1", color: MUTED }}>
        Answer on your Desk or in an inbox note: <b className="font-mono" style={{ color: INK }}>{a.id} yes</b>
      </p>
    </div>
  );

  return (
    <div className="h-full rounded-[34px] bg-[#16150f] p-[9px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15">
      <div className="relative h-full overflow-hidden rounded-[26px] flex flex-col" style={{ background: "#fdfaf0", color: INK }}>
        <div className="absolute left-1/2 -translate-x-1/2 top-1.5 z-10 h-[14px] w-[64px] rounded-full bg-[#16150f]" />
        <div className="flex-1 min-h-0">
          <Scroller scroll={scroll}>
            <div className="px-3 pt-7 pb-3 border-b-[3px]" style={{ background: "#14181a", borderColor: B.accent }}>
              <div className="flex items-center gap-1.5">
                <span className="h-5 w-5 grid place-items-center text-[7px] font-bold text-white shrink-0" style={{ background: B.accent }}>
                  {initials(pulse.company)}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[6px] font-bold uppercase tracking-[0.14em] truncate" style={{ color: B.onDark }}>
                    {pulse.company}
                  </span>
                  <span className="block text-[6.5px] text-white/70">Wednesday · Asia/Singapore</span>
                </span>
              </div>
              <p className="mt-2 font-brand text-[15px] font-bold leading-tight text-white">
                Daily Executive <span style={{ color: B.onDark }}>Briefing.</span>
              </p>
            </div>
            <div className="p-2.5 space-y-2">
              <div className="border-l-[3px] bg-white px-2 py-1.5 text-[7.5px] leading-snug" style={{ borderColor: B.accent }}>
                <p>
                  <span className="text-[6px] font-bold uppercase tracking-[0.1em] mr-1.5" style={{ color: B.accent }}>Focus</span>
                  {pulse.focus}
                </p>
                <p className="mt-0.5">
                  <span className="text-[6px] font-bold uppercase tracking-[0.1em] mr-1.5" style={{ color: MUTED }}>Goal</span>
                  {pulse.goal}
                </p>
              </div>
              <div className="flex border overflow-hidden" style={{ borderColor: WARM }}>
                {cell(redOpen ? 1 : 0, redOpen ? "Red alert" : "All clear", redOpen)}
                {cell(decides.length, "Decisions")}
                {cell(inputs.length, "Inputs")}
                {cell(pulse.daysLeft, "Days left")}
              </div>
              {reds.length > 0 && (
                <>
                  {heading("Urgent red alerts", reds.length, "#991b1b")}
                  {reds.map(card)}
                </>
              )}
              {decides.length > 0 && (
                <>
                  {heading("Decisions required", decides.length, B.accent)}
                  {decides.map(card)}
                </>
              )}
              {inputs.length > 0 && (
                <>
                  {heading("Inputs required", inputs.length, INK)}
                  {inputs.map(card)}
                </>
              )}
              {heading("Autonomous operations", done.length, INK)}
              <div className="border bg-white" style={{ borderColor: WARM }}>
                {done.map((d, i) => (
                  <p key={d.text} className="px-2 py-1 text-[7.5px] leading-snug" style={{ color: BODY, borderTop: i ? `1px solid ${WARM}` : undefined }}>
                    {d.text.replace(/ Nothing to do\.$/, "")}
                  </p>
                ))}
              </div>
              <p className="pt-1 text-[6.5px] leading-snug" style={{ color: MUTED }}>
                Answer on your Desk or send an inbox note. Replies to this email are not read.
              </p>
            </div>
          </Scroller>
        </div>
        <div className="mx-auto mb-1.5 mt-1 h-[3px] w-[70px] rounded-full bg-black/30" />
      </div>
    </div>
  );
}
