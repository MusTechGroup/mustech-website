# Jumpstart pages sprint, 2026-12-08

The founder: "we just heavily updated MusTech OS harness. Can we update Jumpstart assets, the entire flow there?" Scope, confirmed the same day: the MusTech website's Jumpstart pages only.

## Goal

Every Jumpstart page on mustechgroup.com says what MusTech OS does today, in the founder's plain words, with nothing promised that the product does not do.

## In scope

1. `/jumpstart` (`src/app/jumpstart/page.tsx`)
2. `/jumpstart/how-it-works` and `/jumpstart/how-it-works/example`
3. `/jumpstart/mustech-os`, the one-pager, and `public/jumpstart/mustech-os-one-pager.pdf`
4. `/jumpstart/quick-start` and `public/jumpstart/mustech-os-quick-start.pdf`
5. Images and the preview film in `public/jumpstart/` where they show an old screen

Out of scope: founder-course `launch/` (deck, sales page, runsheet, emails), deploys, and pushes.

## Steps, one helper at a time

1. **Truth sheet (read only).** A helper compares the pages with the harness as it is today (founder-course commits since 2026-11-10: Desk, Blueprint, Handbook, Guide, Organisation, Hub updates, trust root, context engine, installers) and writes `docs/JUMPSTART_TRUTH_SHEET_2026-12-08.md`: each stale or missing claim, with page, line, what is true now, and the source file or commit.
2. **Update the pages.** A second helper reads the design skills in full, then changes the pages, images, and PDFs from the truth sheet only. Build must pass.
3. **Fresh check.** A third helper, given no earlier reasoning, checks every claim on the updated pages against the founder-course code and lists what is still wrong.
4. **Settle.** Claude weighs each finding, fixes what is real, rebuilds, and shows the pages on localhost.

## Done when

*   No claim on the pages contradicts the truth sheet or the code.
*   Part names match founder-facing copy: Desk, Blueprint, and Handbook.
*   House style: British English, no em-dashes, serial comma, no labels above headings, no pricing advice.
*   `npm run build` passes and both PDFs are one A4 page each.
*   The founder has the localhost links. Nothing pushed or deployed.

## Checkpoints

After step 1 (what is stale) and after step 4 (pages to look at).
