# Jumpstart pages: what is true now, 2026-12-08

Step 1 of `JUMPSTART_SPRINT_2026-12-08.md`. Checked by Claude only, not yet by a second reader. Main source: `founder-course/jumpstart/CHANGELOG.md` (founder-facing, one entry per release), plus the 6 and 8 December tester emails and the template in `founder-course/os-template/`.

## 1. What MusTech OS is today

*   **Three named parts, plus the Hub.** Desk (your business on one screen), Blueprint (say what you want, get a brief for your AI tool), and Handbook (your business written down). Named 2026-12-02 (CHANGELOG 2026.12.04). The Hub sends updates and new skills to the Desk.
*   **The Desk's screens:** Today, Projects, Money, Leads, Tasks, Decides, plus Organisation, Activity, Guide, Handbook, and Settings (`os-template/dashboard/app/`; CHANGELOG 2026.12.08 and 2026.12.08.1).
*   **The Desk's look:** clean white sheets and charts, not tables. Light or Dark, three colour sets, and a choice of cards on Today (2026.12.08).
*   **Money:** six months in and out, what your cash covers, and where this month's spending went (2026.12.08).
*   **Leads and Tasks** are boards you move along stage by stage. Leads shows who to follow up next (2026.12.08).
*   **Projects:** each project's stages on a timeline, with what is in the way (2026.12.08).
*   **The Desk is the one place you say yes.** Accepting changes, installing an update, and putting one back are buttons there (2026.12.06).
*   **How things get onto the Desk:** say it in your AI tool, write a note, or forward an email (2026.12.08).
*   **A "Work in" button** opens your AI tool: Antigravity, Codex, or Claude Code (2026.12.08).
*   **Blueprint** writes the brief: what you want, by when, which skill, what done looks like, the checks, and what it must never do. You see exactly what your AI tool will get before you copy it (2026.12.08.1).
*   **Guide** starts with the four tools (Desk, Blueprint, Handbook, and your AI tool) and sets out what to ask for by the moments of the month (2026.12.08.1).
*   **Organisation:** only the departments you have, in plain names. Each has a job card: what it reads, what it makes, and what it must never touch (2026.12.06, 2026.12.08).
*   **The flow of work:** you say it; it reads names and figures back; it does the work with the right skill, checked up to three times; you say yes on your Desk (tester email `flow.gif`; 2026.11.26, 2026.12.08).
*   **A quiet second check** on work that leaves the business or touches money (2026.11.26).
*   **Updates come from the Hub to the Desk** each morning from 8:00, with what changes. Nothing installs until you click Install. Nothing about the business is sent to get one (2026.12.07.2).
*   **"Tell MusTech":** your AI writes a short note; you read it and send it from your Desk (tester email 2026-12-08).
*   **Safety box:** on a Mac, commands your AI starts through MusTech OS run inside a sandbox. MusTech's own tools run from a checked copy outside the workspace (2026.12.06).
*   **Branding is for every founder.** A founder with no brand gets three starter brands to pick from or mix (2026.12.04).
*   **Only the founder picks the look** of anything the AI builds (2026.11.24).
*   **Replies the size of the question** (2026.12.04).
*   **Standup:** daily, on the Desk and by email, with your own limit of items and never holding back a Red. Ids such as D-0012 are no longer shown on their own; items show their first line (2026.12.04).
*   **108 skills** in the template (skill scan 2026-12-03; `os-template/.agents/skills/`), installed to fit. **21 department job cards** (commit "Department contracts", 2026-12-06).
*   **Privacy, as told to testers on 2026-12-08:** business records stay on the computer. The Hub knows the licence number, the version, and the department pack asked for, nothing inside the workspace. Notes from the phone pass through it sealed and are deleted once the computer picks them up.
*   **Install flow:** sign up, answer the questions, then the email "Your AI Jumpstart workspace is ready". Open it on the Mac or Windows PC, press its button, and the page says which button to press first (tester emails 2026-12-06 and 2026-12-08).

## 2. Stale or wrong on the pages

| Page and line | Text now | What is true now | Severity |
|---|---|---|---|
| `jumpstart/page.tsx:25, 36, 53` and logos `:100-102` | "Antigravity, Claude Code, and Codex" | House order is Antigravity, Codex, Claude Code | rule breach |
| `mustech-os/page.tsx:79` | "Claude Code, Codex, or Antigravity" | Same order rule | rule breach |
| `jumpstart/page.tsx:25, 36, 53, 95` | "a dashboard and AI co-pilot at your desk" | The product calls it the Desk. Blueprint and Handbook are not mentioned anywhere | stale |
| 32 lines across all Jumpstart pages, `JumpstartDevices.tsx` (13), `jumpstartExamples.ts`, `llms.txt` | "dashboard" | "Desk" | stale |
| `JumpstartDevices.tsx:209` and the laptop mock | "a dark charcoal sidebar, a cream page, and one card per Decide" | The Desk is white sheets with a top bar (Today, Projects, Money, Leads, Tasks, Decides), Light or Dark | stale (looks old) |
| `JumpstartDevices.tsx:434` and asks built at `:51` | "Answer D-0021 on your dashboard" | Items show their first line, not a bare id | stale |
| `jumpstart/page.tsx:203` | "Your dashboard opens on what needs you, Red first" | Still true in substance; rename to Desk. Today now also shows money, projects, and how things get on | stale |
| `JumpstartSafety.tsx:10` | "wait for you on your dashboard" | Desk; and the Desk is now the only place a yes counts | stale |
| `JumpstartSafety.tsx` | three points | Missing: the safety box on a Mac, updates install only on your click, job cards | missing |
| `quick-start/page.tsx:94-98` | "Open your dashboard ... Press Set up my workspace" | The setup page now "tells you which button to press first"; check the real button names before changing | unsure, check |
| `quick-start/page.tsx:105-106` | "scan the code with your phone" | Phone notes now: a capture folder added by one click in Desk Settings, or sealed notes through the Hub | stale, check |
| `quick-start/page.tsx:149, DAILY` | standup "Answer in one line"; phone notes get "a numbered read-back to confirm" | Answers are given on the Desk (email replies are not read). Read-back for phone notes not confirmed in today's code | stale, check |
| `how-it-works/page.tsx:25` | "five checkpoints on your dashboard" | Desk; the plan step is now Blueprint's brief | stale |
| `mustech-os/page.tsx:44` | "you approve on your dashboard, and the gate closes by itself" | Desk | stale |
| `mustech-os/page.tsx:8-25` | "customer replies, receipts, quotes, chasers, a website, and a daily standup" | True but misses Money, Leads, Projects, and Tasks on the Desk | missing |
| Both PDFs | built from the pages above | Regenerate after the pages change | stale |

Checked and still true: "a year of updates included" (`founder-course/PRICING-STRATEGY.md`: first 12 months of the Hub licence in the ticket); "nothing breaks if you stop paying"; Mac or Windows 11; the research section; the instructor section.

## 3. Missing from the pages, most important first

1. The Desk's own screens: Money, Leads, Projects, and Tasks, as pictures.
2. Blueprint: say it in plain words, get a brief your AI tool can follow.
3. Handbook: your prices, sales stages, and ways of working, written down and searchable.
4. Updates from the Hub, on your click only.
5. "Tell MusTech" from the Desk.
6. Starter brands for a founder with no brand yet.
7. The four-step flow: you say it, it reads it back, it does the work, you say yes.
8. Job cards per department, under Organisation.

## 4. Images and film

*   `JumpstartDevices` laptop: shows the old cream dashboard with a charcoal sidebar. Should mirror the new Desk (Today, Light theme).
*   `JumpstartDemo`: an older capture box. Should match Today's "how things get onto your Desk".
*   `mustech_jumpstart_preview.gif/mp4/webm` and `mustech_jumpstart_static.png`: not yet checked frame by frame.
*   Ready to reuse: four GIFs from the 8 December tester email, `founder-course/jumpstart/review/tester-email-20261208/img/` (`desk.gif`, `blueprint.gif`, `handbook.gif`, `flow.gif`), made from the real Desk with sample data.

## 5. Unsure

*   Settled on 2026-12-08: the setup email's button is "Install AI Jumpstart", and its page has two steps, "Download AI Jumpstart" and "Set up my workspace" (`founder-course/hub/service/delivery/static/install.html`, `messages.py`). The phone is added on the Desk's Get started card by pointing its camera at a pairing code (`os-template/dashboard/components/GetStartedCard.tsx`). The Desk takes the approved brand's colours (`os-template/dashboard/app/layout.tsx`).
*   Whether phone notes still get a numbered read-back. The page now says "names and figures are read back to you", which matches step 2 of the tester email's flow.
*   Whether the Hub's sealed phone notes are live for every founder or only testers.
*   Whether 108 skills is the count a founder sees, or the template total before fitting.
