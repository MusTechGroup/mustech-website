// What a founder does after Jumpstart, from the demand research (founder-course,
// jumpstart/review/audits/2026-11-09-demand-research.md) and the skills that ship. No counts on the page (founder, 2026-11-10).
// Every line says what the product does today, cut down on 2026-12-08 from the lines checked in the 8 December review.
// Names and figures in examples are illustrative.

export type Job = {
  id: string;
  tab: string;
  label: string;
  lines: { k: string; v: string }[];
};

export const JOBS: Job[] = [
  {
    id: "customers",
    tab: "Customers",
    label: "Answers ready before customers ask.",
    lines: [
      { k: "Listings", v: "Your products in your words, with the words buyers search for." },
      { k: "Repeat questions", v: "Answers ready for the questions you get every week." },
      { k: "Missed calls", v: "The caller's details taken down and a reply drafted for you to send." },
    ],
  },
  {
    id: "money",
    tab: "Money",
    label: "Receipts, quotes, chasers, and filing dates, in one place.",
    lines: [
      { k: "Receipts", v: "Logged with date, amount, and GST, ready for your accountant." },
      { k: "Quotes", v: "From your price list, every total worked out by a calculation." },
      { k: "Late payments", v: "A polite chaser drafted for each overdue invoice. Your bank stays closed." },
    ],
  },
  {
    id: "website",
    tab: "A website",
    label: "A website in six stages, with five checkpoints for your yes.",
    lines: [
      { k: "Look", v: "Two or three looks in your brand to choose from." },
      { k: "Checks", v: "Checked and fixed before anything goes live." },
      { k: "Go live", v: "You buy your address and press Publish yourself." },
    ],
  },
  {
    id: "operations",
    tab: "Every day",
    label: "Say it once, from your phone or laptop.",
    lines: [
      { k: "Capture", v: "A promise, an order, or a worry, in your own words." },
      { k: "Read-back", v: "Names and figures read back for you to confirm." },
      { k: "Limits", v: "If it needs to go past a limit, it asks you first on your Desk." },
    ],
  },
];
