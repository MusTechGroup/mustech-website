# Review brief: the Jumpstart pages, 2026-12-08

You are a fresh reviewer. You have not seen how these pages were written. Read only; the one file you write is the report named at the end. Do not edit, commit, push, deploy, or approve anything. Do not wait on any approval prompt: if a step needs one, skip it and say so in the report.

## What to review

The MusTech website's Jumpstart pages, running locally at http://localhost:3005 (a Next.js dev server; do not stop it):

1. `/jumpstart` (source `src/app/jumpstart/page.tsx` and the `src/components/Jumpstart*.tsx` it imports, with `src/lib/jumpstartExamples.ts`)
2. `/jumpstart/mustech-os` (one-pager; `src/app/jumpstart/mustech-os/page.tsx`, `src/components/OnePager.tsx`, `src/components/mustech-os-jobs.ts`)
3. `/jumpstart/quick-start` (`src/app/jumpstart/quick-start/page.tsx`)
4. `/jumpstart/how-it-works` and `/jumpstart/how-it-works/example`

Repository: `/Users/taufiqbmr/Documents/MusTech Group/mustech-website`. The latest commit is `b2980fd`; later uncommitted edits are part of the review.

To see the page: sections fade in as they scroll into view, so a single tall headless screenshot shows blank areas. Either read the source, or use Chrome one screen at a time (scroll each section's `id` into view, then screenshot). If you open a Chrome tab, close it when done.

**Being redone now, so skip their looks:** the "Ask at your desk" demo (`JumpstartDemo.tsx`) and the phone in the stand-up section (`JumpstartDevices.tsx`, `Phone`). Do judge whether each section earns its place on the page.

## What the product is today (the source of truth)

Repository `/Users/taufiqbmr/Documents/MusTech Group/founder-course`:

*   `jumpstart/CHANGELOG.md`: founder-facing changes, newest first. The 8 December entries describe the current Desk.
*   `os-template/`: what installs for a founder. `os-template/dashboard/` is the Desk; `os-template/AGENTS.md` lists what the organisation does; `os-template/tools/hq.py` is the runtime.
*   `hub/service/delivery/` (the setup email and install page), `installer/`.
*   `jumpstart/review/tester-email-20261208/a-built.txt`: the latest plain-words description sent to testers.

## The founder's rules for this copy (check every one)

1.  "AI" appears once on the main page, in the hero's first sentence. Allowed exceptions: the search title, the instructor's WPP credit and talk titles, plan and product names (Claude, ChatGPT, Google AI, "AI Jumpstart" where it is the literal name of the email, installer button, or app), and the register form. Everything else describes an organisation: departments, workflows, and value. Never "AI tool".
2.  Tools are always listed as Antigravity, Codex, Claude Code, in that order.
3.  Part names: Desk, Blueprint, Handbook.
4.  No labels or eyebrows above headings. No pricing advice to merchants. No competitor names.
5.  Never imply MusTech takes or stores the founder's data.
6.  British English, no em-dashes, a serial comma in every list of three or more.
7.  Claim only what ships to founders today.

## Questions to answer

1.  **Claims.** Every factual claim on the five pages: true in the code today, partly true, or false? Give the page line, the claim quoted, and the evidence (file and line in founder-course).
2.  **Rules.** Every breach of the rules above, with the line.
3.  **Too many sections.** The founder says the main page "feels like too many sections". List the sections in order with what each one does for a founder deciding whether to sign up. Recommend which to cut or merge to reach a tighter page, and why. Give one recommended order.
4.  **Design.** A short critique of the main page as a design director would give it: the three to five problems that matter most, each with a concrete fix. Ignore the two parts being redone.
5.  **Consistency.** Places where the five pages disagree with each other (names, numbers, steps, what the founder gets).

## Report

Write `/Users/taufiqbmr/Documents/MusTech Group/mustech-website/docs/JUMPSTART_REVIEW_2026-12-08.md`, in British English with no em-dashes. Start with a "Most important" list of at most eight findings, each one line, ranked. Then the five sections above. Mark each finding "certain" or "check", and say plainly what you could not verify.

Your final reply: under 150 words, the eight most important findings.
