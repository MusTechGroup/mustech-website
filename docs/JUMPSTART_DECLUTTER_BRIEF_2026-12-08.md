# Brief: declutter the Quick start and the One-pager, 2026-12-08

The founder's words: "Quick Start and One Pager ... are extremely cluttered and a word vomit."

You own these files only. Do not edit anything else: another agent is editing the main Jumpstart page (`src/app/jumpstart/page.tsx`, `src/components/Jumpstart*.tsx`, `src/lib/jumpstartExamples.ts`) at the same time.

*   `src/app/jumpstart/quick-start/page.tsx` (web page and the A4 PDF)
*   `src/app/jumpstart/mustech-os/page.tsx`, `src/components/OnePager.tsx`, `src/components/mustech-os-jobs.ts` (web one-pager and the A4 PDF)
*   `public/jumpstart/mustech-os-one-pager.pdf`, `public/jumpstart/mustech-os-quick-start.pdf` (regenerated, never hand-edited)

Repository: `/Users/taufiqbmr/Documents/MusTech Group/mustech-website`. A dev server runs on http://localhost:3005; do not stop or restart it. Do not commit, push, or deploy. Do not wait on any approval prompt: if a step needs one, skip it and say so.

## Read first, in full (not the first lines)

1.  `/Users/taufiqbmr/Documents/MusTech Group/.agents/skills/frontend-design/SKILL.md`
2.  `/Users/taufiqbmr/Documents/MusTech Group/.agents/skills/critique/SKILL.md`
3.  `/Users/taufiqbmr/Documents/MusTech Group/.agents/skills/polish/SKILL.md`
4.  `/Users/taufiqbmr/Documents/MusTech Group/.agents/skills/clarify/SKILL.md` (the words)
5.  `~/.claude/skills/redesign-existing-projects/SKILL.md` and `~/.claude/skills/minimalist-ui/SKILL.md`
6.  `mustech-website/DESIGN.md`
7.  `mustech-website/docs/JUMPSTART_REVIEW_2026-12-08.md`: an outside review of these pages. Its claim findings for these files are already fixed; use it for context.

## What each page is for

*   **One-pager** (`/jumpstart/mustech-os` and its PDF): what MusTech OS is, for a founder revisiting after the course or someone they forward it to. The founder's standing rule: "one-pager = one page". On the web, fixed blocks; the PDF is one A4 infographic, not a wall of text. Scannable in 30 seconds.
*   **Quick start** (`/jumpstart/quick-start` and its PDF): the steps to get set up, and nothing else. A person follows it with the installer open beside it. One action per step, one line each.

## The job

1.  Cut words hard. Aim for at most half of today's word count on each page, and say the before and after counts in your report. Every block earns its place or goes. No repeated points across blocks.
2.  More picture, less text: where a block explains something visual, show it (a simple diagram, the real screens in `public/jumpstart/os/desk.gif`, `blueprint.gif`, `handbook.gif` on the web; a still frame or a plain diagram in the PDF, since PDFs cannot animate).
3.  Keep every claim true. Do not add new claims. When you cut, keep only claims that are already on the page (they have been checked against the product). Facts that must stay right: tools are Antigravity, Codex, Claude Code in that order; macOS 13.5 or later, or Windows 11; the three parts are Desk, Blueprint, and Handbook; the install steps are "Install AI Jumpstart" in the email, then "Download AI Jumpstart" and "Set up my workspace"; the Desk's Get started card has "Connect your AI" and "Add your phone and iPad".
4.  Both PDFs must stay one A4 page each. Rebuild with `bash scripts/guides-pdf.sh` from the repository root; it fails if a PDF is longer than one page.

## The founder's copy rules (every one)

*   "AI" only where it is a literal name: "Install AI Jumpstart", "Download AI Jumpstart", "Connect your AI", the "Claude, ChatGPT, or Google AI" plans. Everything else describes an organisation: departments, workflows, and value. Never "AI tool".
*   No labels or eyebrows above headings (small uppercase kickers over a title). The founder despises them.
*   British English, no em-dashes (use a hyphen, colon, or comma), a serial comma in every list of three or more.
*   Never imply MusTech takes or stores the founder's data.
*   No pricing advice, no competitor names.
*   Plain words for a non-technical owner. No jargon such as "gates", "ledger", "Decide", or "Red" unless the page explains it in the same line; prefer plain words ("needs your yes").

## Done when

*   Both pages and both PDFs are visibly shorter and calmer, with type check clean (`npx tsc --noEmit -p .`) and `bash scripts/guides-pdf.sh` passing.
*   You looked at each web page in Chrome one screen at a time (scroll, then screenshot) and at each PDF, and fixed what looked wrong. Close every Chrome tab you open.
*   Report, under 200 words: word counts before and after for each page, what blocks you cut or merged, anything you were unsure about, and any claim you could not keep true.
