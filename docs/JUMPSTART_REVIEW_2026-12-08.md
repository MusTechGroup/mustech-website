# Jumpstart pages: fresh review, 8 December 2026

Reviewer: a fresh reviewer, read only. Scope: `/jumpstart`, `/jumpstart/mustech-os`, `/jumpstart/quick-start`, `/jumpstart/how-it-works`, and `/jumpstart/how-it-works/example`, at commit `b2980fd` plus the uncommitted edits to `src/app/jumpstart/page.tsx` and `src/components/JumpstartParts.tsx`. Source of truth: `founder-course` at `2cf1aaf`.

Line numbers below are in `mustech-website/src/...` unless a path starts with `founder-course/`. "certain" means I read both sides; "check" means the evidence is partial or needs the founder's judgement.

## Most important

1. **The forwarded-email claim is now overstated (certain).** Today's uncommitted edit removed "once you switch that on" (`app/jumpstart/page.tsx:145`), but forwarding is a gate that starts Off and needs the standup email set up first.
2. **The contractor example names a department that does not exist and the wrong count (certain).** "Suppliers" is not one of the 21 departments, and Roslan's calibration installs 14, not 12 (`lib/jumpstartExamples.ts:54-60`).
3. **The tools are in the wrong order on the quick start (certain).** The pills read Claude Code, Codex, Antigravity (`app/jumpstart/quick-start/page.tsx:109-111`).
4. **The macOS minimum is wrong on two pages (certain).** The pages say macOS 13, but the installer needs 13.5 (`app/jumpstart/page.tsx:311`, `quick-start/page.tsx:171`).
5. **The pages disagree on website checkpoints (certain).** The one-pager says six sprints "each with a checkpoint", how-it-works says five, and the product has five.
6. **The main page has 10 sections, three of which reuse one example switch (certain).** Merge Demo, Organisation, and Stand-up into one, fold Research into Safety, and drop the second link to the film. That gives 7 sections.
7. **"New to AI tools" is on the register form (certain that it is there, check whether the form exception covers it).** The rule is "never 'AI tool'" (`components/JumpstartRegisterForm.tsx:159`).
8. **The one-pager has drifted from the product (certain).** It says "dashboard" three times instead of Desk, offers an automatic reply for missed calls (the product only has an automatic reply for email), and says "filing dates sit in your calendar" (they sit in a `calendar.md` file).

What I could not verify: the page in a browser (I read the source and checked that all five routes return 200 on localhost:3005, but took no screenshots); the A4 PDFs (no PDF text tool on this machine, though both were rebuilt at 22:37 today); the instructor's credits; whether a year of updates is a sold term; and how the founder means the register-form exception.

---

## 1. Claims

### Main page, `/jumpstart`

| Line | Claim | Verdict | Evidence |
|---|---|---|---|
| page.tsx:96 | "departments that know your prices, your customers, and your deadlines" | True | Finance catalogue is "the only prices any agent quotes" (`founder-course/os-template/company-hq/03-company-machine/finance/README.md:13`); commitments ledger (`os-template/AGENTS.md:84`). certain |
| page.tsx:96 | "Your Desk shows it all on one screen, and nothing reaches a customer until you sign it off" | True | `os-template/AGENTS.md:30,36,69` (silence never consent; never sends; the send gate sends only on "Approve and send"). certain |
| page.tsx:131 | Website as "a plan, a checkpoint at every stage, and a real site on her own address. She ... presses Publish herself" | True | `os-template/.agents/skills/design-stages/SKILL.md:15-64`; `site-and-domain/SKILL.md:23,31-32`. certain |
| page.tsx:145 | "Mention what is happening in a chat, a note from your phone, or an email you forward" | **Partly true** | Forwarding is the `forwarded-email` gate, which the founder must approve and which "needs the standup email set up" (`os-template/AGENTS.md:66`). On the Desk it shows "Off" until opened (`os-template/dashboard/components/RouteSheet.tsx:84,127`). The removed "once you switch that on" was correct. certain |
| page.tsx:145 | The departments "check each other's work" | Partly true | The second check is "when switched on" (`os-template/AGENTS.md:63`), and covers work that leaves the business or touches money (`jumpstart/CHANGELOG.md:118`). check |
| JumpstartParts.tsx:16 | Desk: "money in and out, your leads, your projects, and your tasks. Anything that needs your yes sits at the top" | True | `jumpstart/CHANGELOG.md:33-35`; Red and Decides come first on Today (`os-template/dashboard/app/page.tsx:211-271`). certain |
| JumpstartParts.tsx:26 | Blueprint "lays out the steps, which department does each one, what gets checked, and what is still missing" | Partly true | Blueprint writes a brief that the founder copies into their AI tool (`jumpstart/CHANGELOG.md:20-21`; tester email lines 10-11). The page never says the founder hands the brief over, and the example stories (below) read as if Blueprint starts the departments itself. check |
| JumpstartParts.tsx:36 | Handbook: "Search it like your own company website ... ask for a change and the work follows" | True | The docs portal is "a read-only website, with search ... changes still go through the inbox" (`os-template/AGENTS.md:74`). certain |
| page.tsx:161, jumpstartExamples skills | "reading contracts, chasing payments, and handling scope changes" | True | Skills `read-contract`, `chase-payments`, and `scope-change` exist in `os-template/.agents/skills/`. certain |
| jumpstartExamples.ts:53 | Contractor story: "Suppliers looks up the prices ..."; "Contracts and legal adds his clause on delays" | **False / partly true** | There is no Suppliers department (21 folders under `os-template/company-hq/`; the supplier list lives in Finance, `finance/README.md:29`). Contracts and legal "never writes clauses" (`contracts-and-legal/README.md:7`). "His clause" could mean his own saved terms (the agreements library), but most readers will take it to mean the department writes one. certain (Suppliers), check (clause) |
| jumpstartExamples.ts:54-60 | Roslan gets 12 departments, including "Suppliers" and "Compliance" | **False** | `jumpstart/uat/results/summary.json` (8 Dec 19:00): P13 Roslan installed 14. "Compliance" is shown on the Desk as "Licences and filings" (`os-template/dashboard/lib/names.ts:13`). Hakim 15 and Daniel 16 do match. certain |
| jumpstartExamples.ts:96 | Agency: "Contracts and legal writes the scope" | Partly true | Same "never writes clauses" limit. The scope is a project-management or proposal job (`proposal-draft`). check |
| page.tsx:181,191 | "MusTech OS is built to your needs"; "{person} gets N departments" | True apart from Roslan's count | Calibration is deterministic from the answers (`jumpstart/calibrate.py:1-12`). certain |
| page.tsx:197 | "On day one, a guided intake puts every open job, unpaid invoice, quote, and deadline into one ledger. The files stay on your computer" | True | `os-template/.agents/workflows/empty-the-head.md:1-12`; `os-template/LICENSE.md` §1. certain |
| page.tsx:216 | "Your Desk opens on what needs your yes, Red first ... The same stand-up arrives by email" | Partly true | Red first is true. The email only starts after the founder sets up their own SMTP app password in `.env` (`os-template/.agents/workflows/setup.md:14`; `daily-command/playbooks/standup-email-setup.md`). That is presumably done in class, but the page states it as automatic. check |
| JumpstartSafety.tsx:12 | "Sending, paying, publishing, and deleting wait for your click on your Desk. Silence is never a yes." | Partly true | The second sentence is true (`AGENTS.md:30`). For the first: only email sending has a Desk button (the send gate). The organisation never pays, publishes, or deletes at all (`AGENTS.md:36`), so "wait for your click on your Desk" suggests pay and publish buttons that do not exist. Suggested wording: "It never sends, pays, publishes, or deletes on its own." certain |
| JumpstartSafety.tsx:16 | "A guard written in code checks every step. When it stops one, it tells you what to do instead." | Partly true | `os-template/tools/agent_guard.py` covers Antigravity and Codex. Claude Code in a workspace "has no guard hook" and uses `.claude/settings.json` permissions instead (`agent_guard.py:1-30`). check |
| JumpstartSafety.tsx:20 | "Every decision you make is kept on your own computer, where nothing else can change it." | Partly true | The decision log is "written by `tools/hq.py` only" (`AGENTS.md:93`), and the guard blocks the AI from writing to it (`agent_guard.py:999`). But the founder and other programs can still edit the file. "Your AI cannot change it" is the accurate version. certain |
| JumpstartSafety.tsx:24 | Updates "arrive on your Desk with a note on what changes. Nothing installs until you press Install." | True | `jumpstart/CHANGELOG.md:49`, plus 2026.12.06.1 "Only your own click on your Desk installs an update". certain |
| JumpstartSafety.tsx:41 | "Before anything ships, an independent reviewer is set on it to find a way round. Each gap it finds is closed and tested." | Partly true | Audits did run: `ad88374` "settle the final audit (code 6/10, screens 6/10)", plus `31c4e7c` and `43a9a50`. But 2026.12.08.2 (`2cf1aaf`) shipped the same day as a fix with no review in its history, and settled findings were not all re-audited. Either "before anything ships" or "each gap ... closed" overstates. check |
| JumpstartResearch.tsx:5 | "studies from IMDA, UOB, and OpenAI" | True | `jumpstart/review/audits/2026-11-09-demand-research.md` names IMDA, UOB, and OpenAI. certain |
| JumpstartResearch.tsx:8-11 | The four "Our fix" lines | True | `answer-kit`, `proposal-draft` with `figures-check`, `receipt-log`, and `AGENTS.md:31` (no invented facts). certain |
| page.tsx:271-282 | Instructor: "One founder and his own organisation run Saalihat, jenazah.sg, and TaraBase", plus the WPP, Sephora, Google, SMU, ESSEC, HKU, and CityU credits | Not verifiable from founder-course | Outside the source of truth. check |
| page.tsx:305 | "Two days, three hours a day" | True (as decided) | Confirmed by the founder on 2026-11-01 (`jumpstart/review/audits/2026-11-01-market-readiness-SETTLED.md:11,36`). certain |
| page.tsx:311 | "A Mac (macOS 13 or later) or a Windows 11 PC" | **False in detail** | `founder-course/installer/runtimes.lock.json:61`: `"macos_minimum": "13.5"`. Windows 11 is true (`installer/README.md:9`). certain |

### Film (main page and how-it-works), `JumpstartHowItWorksPlayer.tsx`

| Line | Claim | Verdict | Evidence |
|---|---|---|---|
| 45, 171 | "six sprints, and your yes at each checkpoint"; sprint names Ground, Shape, Look and words, Build, Check, Go live | True | `design-stages/SKILL.md:15-59`. certain |
| 34, 181 | "Read 14 chat orders", "Read 6 reviews" | True with a condition | The organisation reads only what the founder hands over (`AGENTS.md:35`; `design-stages` "evidence the founder already has"). The film does not show her handing the chats over. check |
| 36 | "Three looks in her brand colours" | Partly true | The product offers "two or three directions" (`design-stages/SKILL.md:35`). The one-pager says "Two or three". certain |
| 38, 314-317 | "critique, polish, harden, and adapt" every time | True | `design-stages/SKILL.md:47-55,69`. certain |
| 346-349 | Domain in her name with auto-renew on; padlock checked on her phone | True | `site-and-domain/SKILL.md:23,32`. certain |

### `/jumpstart/how-it-works`

| Line | Claim | Verdict | Evidence |
|---|---|---|---|
| page.tsx:24 | "plans the work in stages, keeps a written record after each one, and picks up exactly where it stopped, even in a new session" | True | `project-run` description and its documentation loop. certain |
| page.tsx:25 | "five checkpoints on your Desk: the brief, the plan, the look and words, a first look at the built pages, and the go-ahead" | True | Checkpoints 1 to 5 in `design-stages/SKILL.md:23,32,39,45,57`; each is raised as a Decide (`project-run/SKILL.md:35`). certain |
| page.tsx:26 | "opens your address itself to check it worked" | True | `site-and-domain/SKILL.md:32`. certain |
| page.tsx:27 | "Every install carries its own project manager and website playbook ... Founders who build their own app get more." | True | project-management and user-experience are installed for 24 of 24 profiles (`uat/results/summary.json`); `design-stages:11`. certain |
| page.tsx:40 | "Every step is what MusTech OS does today after Jumpstart." | True, with the "three looks" detail above | certain |

### `/jumpstart/mustech-os` (`page.tsx` and `mustech-os-jobs.ts`)

| Line | Claim | Verdict | Evidence |
|---|---|---|---|
| page.tsx:25 | "bring you a standup every morning" (and "by email" at 123) | Partly true | The email needs the SMTP setup described above. check |
| page.tsx:44 | "you approve on your Desk, and the gate closes by itself" | True | Gates in `AGENTS.md:65-70`. certain |
| page.tsx:50 and jobs.ts:89 | "with a year of updates included" | Unverified | The licence runs a year, with renewal in month 11 (`hub/service/payments/README.md:33-35`; `hub/service/migrations/0006_ops_tests.sql:20`). I found no statement that a year of updates is part of the offer. check |
| page.tsx:58 | "0 business files sent to MusTech" | True with a nuance | Phone notes pass through the Hub sealed and are deleted on pickup (tester email line 34). That is not a stored file, but "sent" could be challenged. check |
| page.tsx:123 | Standup "in your own brand colours" | True | `os-template/tools/hq.py:5460-5463`. certain |
| jobs.ts:32 | Missed calls: "One fixed automatic reply only if you approve it." | **False for calls** | `missed-call` "Never calls, texts, or books anyone" (its SKILL.md description and line 26). The `auto-reply` gate is for emails only ("Reply automatically when someone emails me", `AGENTS.md:70`). certain |
| jobs.ts:46 | "which Singapore grants you may qualify for" | Partly true | `grants-check` "never says the business qualifies". It quotes who may apply and what to check. "Which grants to look at" would match. check |
| jobs.ts:46 | "filing dates sit in your calendar" | Misleading | Dates go to `company-admin/calendar.md` in the workspace (`site-and-domain/SKILL.md:23`). The founder's own calendar is read-only and only behind a gate (`AGENTS.md:67`). certain |
| jobs.ts:48 | Receipts "logged with its date, amount, and GST" | True | `receipt-log` description (GST as printed, never worked out). certain |
| jobs.ts:49 | Quotes "worked out by a calculation" | True | `proposal-draft` and `figures-check` (`finance/README.md:13`). certain |
| jobs.ts:59 | "Project management and design (every install)" | True | 24 of 24 profiles. certain |
| jobs.ts:64 | "six sprints, each with ... a checkpoint for your yes" | **Partly true** | Sprint 6 has no checkpoint; there are five (`design-stages/SKILL.md:57-64`). The skill's own one-line description says "each", so the error starts upstream. certain |
| jobs.ts:67 | "Two or three looks" | True | `design-stages:35`. certain |
| jobs.ts:77 | Department "Founder's Office" | True | Core, always installed (`AGENTS.md:32`). The Desk calls this part "Your day" (`dashboard/lib/names.ts:7`). certain |

### `/jumpstart/quick-start`

| Line | Claim | Verdict | Evidence |
|---|---|---|---|
| 53, 56-57 | Pay by PayNow or card first, then the questionnaire | True in order | `hub/service/payments/payments.py:105-120` ("Payment confirmed. Next, your questionnaire."); HitPay. The page says payment opens at sign-up, but payment is only opened per cohort by the founder. check |
| 65 | Email "Your AI Jumpstart questionnaire" with a "Start Survey" button | Subject true, button wrong | The button is "Answer the questionnaire" (`payments.py:120`). certain |
| 71 | Email "Your AI Jumpstart workspace is ready" with "Install AI Jumpstart" | True | `hub/service/delivery/messages.py:43,50`. certain |
| 87 | Pill "Download for Mac" | Minor mismatch | The real button is "Download AI Jumpstart" (`hub/service/delivery/static/install.html:36`). certain |
| 95, 99 | "Set up my workspace", Desk at localhost:3100 | True | `install.html`; `os-template/dashboard/package.json:7`. certain |
| 106 | "On your Desk's Get started card, connect the one you already pay for ... then point your phone's camera at the code" | True | `dashboard/components/GetStartedCard.tsx:59,118-130` (the real step titles are "Connect your AI" and "Add your phone and iPad"). certain |
| 126 | "Your brand (or one of three starter brands)" | True | `jumpstart/CHANGELOG.md:96`. certain |
| 164 | "Press Send a new link on the setup page" | Minor mismatch | The button is "Send me a new link" (`install.html`). certain |
| 166 | "Open AI Jumpstart in Applications" to uninstall | True on a Mac only | On Windows, uninstalling is "Uninstall MusTech OS" in Apps and features (`installer/windows/installer.nsi:140,156`). certain |
| 171 | "Mac (macOS 13+)" | **False in detail** | 13.5 (see above). certain |
| 185 | "No Terminal and nothing technical" | Partly true | The standup email needs a Gmail app password typed into `.env` (`standup-email-setup.md` steps 1-4). check |

## 2. Rule breaches

| Rule | Where | Breach | Mark |
|---|---|---|---|
| 1. "Never 'AI tool'" | `components/JumpstartRegisterForm.tsx:159` | "Not technical, and new to AI tools". The form is an allowed exception for "AI", but the rule bans "AI tool" outright. Suggest "Not technical, and new to all this". | certain (present), check (exception) |
| 1. AI once on the main page | page.tsx:89, 24/35/52, 277, 311; carousel | All other uses fall under the listed exceptions (search title, JSON-LD name, WPP credit, talk titles, plan names). No breach found. | certain |
| 2. Tool order | `app/jumpstart/quick-start/page.tsx:109-111` | Pills read Claude Code, Codex, Antigravity. | certain |
| 2. Tool order (plans) | page.tsx:311; quick-start/page.tsx:172 | "Claude, ChatGPT, or Google AI" is the reverse of the tool order (Google AI pairs with Antigravity, ChatGPT with Codex, Claude with Claude Code). | check |
| 3. Part names | `components/mustech-os-jobs.ts:33,86,87` | "your dashboard" three times, where the product's name is Desk. | certain |
| 4. No labels above headings | `components/JumpstartSafety.tsx:34` | A yellow tracked "01" to "04" sits above each card title. | check |
| 4. No labels above headings | page.tsx:303,309,315 | Yellow uppercase "Your time", "What you need", and "After you register" above each block. They act as small headings, but are styled as eyebrows. | check |
| 4. No labels above headings | `components/OnePager.tsx:28-30` | "Jumpstart Materials" tag beside the product name in the header. | check |
| 4. Pricing advice | `lib/jumpstartExamples.ts:123` | "Draft a reply offering the raw footage as a paid extra" puts a way to charge more into the founder's mouth. | check |
| 4. Competitors | `JumpstartResearch.tsx:5` | "OpenAI" is cited as a study source, not a competitor. Probably fine. | check |
| 5. Data | `mustech-os/page.tsx:58` | "0 business files sent to MusTech" is true, but phone notes do pass through the Hub (sealed). No breach, but a careful reader could ask. | check |
| 6. British English, em-dashes, serial comma | All five pages | No em-dashes in rendered text (only in a code comment, `Footer.tsx:152`). No American spellings in rendered text. Every list of three or more I checked has a serial comma. | certain |
| 6. Typo | `app/jumpstart/page.tsx:26` | Meta description: "taught by Taufiq Rashid. a whole organisation" (lowercase "a" after a full stop). | certain |
| 7. Claim only what ships | See section 1 | The main breaches: forwarded email (page.tsx:145), Suppliers and the count of 12 (jumpstartExamples.ts:54-60), missed-call auto-reply (jobs.ts:32), checkpoint count (jobs.ts:64), macOS 13, and "before anything ships, an independent reviewer" (JumpstartSafety.tsx:41). | certain / check as marked |

## 3. Too many sections

The main page in order. The side rail numbers these 01 to 10 with the labels Launch, Film, Parts, Demo, Stack, Stand-up, Safety, Research, Crew, and Dock.

| # | Section | What it does for a founder deciding to sign up |
|---|---|---|
| 1 | Hero | Says what it is and who it is for, plus the three tools. Essential. |
| 2 | Film, "Make me a website" | Shows one outcome they want, from first line to live site, with their yes at each step. The strongest proof on the page. |
| 3 | Parts: Desk, Blueprint, Handbook | Shows what they get, as real screens. Essential. |
| 4 | Demo, "Ask at your desk" | One question answered from their records. It overlaps with 2 (asking for work) and 5 (departments), and is being redone. |
| 5 | Organisation, "built around you, not a template" | Their departments plus an animated diagram of work passing through "You". The diagram is abstract, and the message ("departments work, you check") is already said in 1, 3, and 7. |
| 6 | Stand-up, "Every morning, the business reports in" | Shows the daily habit: Desk plus email. Strong and concrete. |
| 7 | Safety, "You stay in charge" | Answers "can I trust it?". Needed. |
| 8 | Research, "Built on what owners told us" | Four needs, each with "Our fix", which repeats 5 and 7. It ends with a link to the film they have already seen in 2. |
| 9 | Instructor | Credibility. Needed, but long. |
| 10 | Register | The action. Needed. |

Sections 4, 5, and 6 share one example switch. A founder has to pick a business three times, and each pick blanks the section for 750 ms ("Setting up ...'s business"). They are one idea, "a working day in one business", told three ways.

**Recommendation: 7 sections.**

1. **Hero.** Unchanged.
2. **Film.** Unchanged.
3. **Parts.** Desk, Blueprint, and Handbook. Add one line saying Blueprint hands its brief to their tool.
4. **One business, one day** (a merge of 4, 5, and 6). One switch at the top. Lead with the stand-up (Desk plus email). Under it, the one-sentence department story ("A homeowner in Bishan asks ...") and the department list. Keep the "Ask at your desk" exchange as an optional second view only if the redone version earns it. Drop the flow diagram: it is the most abstract visual on the page and says nothing the stand-up does not show better.
5. **You stay in charge** (a merge of 7 and 8). The four safety points, then one line of research ("Built from owner forums, freelance job boards, and studies from IMDA, UOB, and OpenAI"). Drop the four "Our fix" cards and the link card back to the film.
6. **Instructor.** One paragraph and the three credits; move the academic list to /about.
7. **Register.**

Why this order: the outcome (film), then what they get (parts), then what living with it is like (one day), then trust (safety), then who teaches it, then the ask. Each section answers a different question, and the example is picked once.

## 4. Design critique (main page, leaving out the demo and the phone)

This is from the source only; I did not view the page in a browser. Each point names its fix.

1. **Every section has the same rhythm, so nothing stands out.** Ten scenes share `py-10 sm:py-20`, the same left-aligned `max-w-3xl` heading with a paragraph under it, and a module below. The film, the most persuasive part, gets the same frame as Research. Fix: merge to seven sections (above), then vary the scale. Give the film a full-bleed, taller frame. Compress Safety and Instructor into tighter, two-column bands. Leave a visible pause (more space) before Register.

2. **The display type competes with itself.** The film's h2 runs up to 4.5rem, close to the hero's 5.5rem. The new Parts accordion titles run up to 3.75rem, larger than most section headings (3.25 to 3.5rem). There are three peaks in the first three screens. Fix: use one ladder, with the hero largest, every section h2 one size, and the Part names at h3 size (about 2rem). Mark the open Part with colour and the yellow square, not size.

3. **Card grids repeat and look templated.** Safety and Research are both 2x2 bordered grids on `#0b0b0a`, each with a small yellow tag above a bold title. Next to each other they read as one block twice. Fix: show Safety as a short list next to one real Desk screenshot of a Decide card with Approve and Hold, so the "your yes" promise is shown, not told. Research becomes one sentence (point 5 above).

4. **The section rail advertises the length and uses jargon.** `DeckRail` prints "01 Launch" to "10 Dock" down the right edge. A founder reads "10 sections" before reading anything else, and "Stack", "Crew", and "Dock" mean nothing to them. Fix: remove the rail, or after the merge show five plain anchors (The film, What you get, A day, Safety, Register).

5. **The example switch feels like friction, not play.** The same three-way switch appears three times, and every press hides the content behind a fake "Setting up ..." bar. Fix: one switch, kept in view at the top of the merged section, that swaps instantly (keep a short fade). The 750 ms build delay only adds waiting.

## 5. Consistency between the five pages

| Topic | Disagreement | Mark |
|---|---|---|
| Standup spelling | Main page: "stand-up" (page.tsx:213, 216, comment 208). Mustech-os, quick-start, and the product: "standup". | certain |
| Name of the screen | Main page, quick start, and how-it-works say "Desk". The one-pager job lines say "dashboard" (jobs.ts:33, 86, 87). | certain |
| Website checkpoints | How-it-works: five. One-pager: six sprints "each with a checkpoint" (jobs.ts:64). Film: "your yes at each checkpoint" (neutral). | certain |
| Number of looks | Film: "Three looks". One-pager: "Two or three looks". | certain |
| Department names | Main page: "Project management", "Sales pipeline", "Compliance", "Suppliers", "Go-to-market". One-pager: "Sales and customer care", "Finance and company admin", "Project management and design", "Founder's Office". The Desk (`names.ts`): "Projects", "Sales", "Licences and filings", "Go to market", "Your day". A founder will see the Desk names. | certain |
| Course format | Main page: "Two days, three hours a day" (no mention of in person). One-pager and quick start: "two days, in person". None says both. | certain |
| Call to action | "Register early interest" (hero), "Register your interest" (heading and example end card), "Register interest for the inaugural cohort" (button). | certain |
| Seat versus interest | The main page only collects interest ("costs nothing, commits you to nothing"). The quick start opens with "Reserve your Jumpstart seat. Pay by PayNow or card." This is fine as class material, but the main page links to it as "Quick start" from how-it-works. | check |
| Button names | Quick start: "Start Survey", "Send a new link", "Download for Mac". Product: "Answer the questionnaire", "Send me a new link", "Download AI Jumpstart". | certain |
| Setup steps | Quick start: "Connect your tools and your phone". Desk: "Connect your AI" and "Add your phone and iPad". | certain |
| macOS | Both the main page and the quick start say 13; the product needs 13.5. | certain |
| What runs it | Main page: "Works with" Antigravity, Codex, Claude Code (correct). One-pager: "Antigravity, Codex, or Claude Code" (correct). Quick-start pills reversed. | certain |

Not checked: whether the A4 PDFs match the pages word for word (no PDF text tool here). Both PDFs were rebuilt at 22:37 today from the same components, so they should carry the same issues as the one-pager and quick start.

No approval prompts came up during this review, so nothing was skipped for that reason.
