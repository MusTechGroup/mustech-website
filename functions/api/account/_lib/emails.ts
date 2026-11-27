// The MusTech account's own emails: wording and look. Pure: no network, no clock.
// Look: MusTech-Core/docs/MUSTECH_ACCOUNT_DESIGN.md and the approved email on the concept page
// (account-stage3/concepts.html, "New-device email"): the emblem, one heading, short lines, a quiet foot.
// Rules kept: no link that signs anybody in, no button, no name typed by a stranger echoed back, nothing
// about any product, British English, no em-dash.

export interface Rendered {
  subject: string;
  text: string;
  html: string;
}

export interface AccountEmail {
  to: string;
  rendered: Rendered;
}

/** What the sign-in service posts to the Send Email hook (the parts used here). */
export interface HookPayload {
  user: { email?: string };
  email_data: { token?: string; email_action_type?: string };
}

const ACCOUNT_ADDRESS = "mustechgroup.com/account";
const ADDRESS_HTML = "mustechgroup<span>.</span>com<span>/</span>account";
const EMBLEM = "https://mustechgroup.com/brand/mustech-emblem-trim.png";
const FOOT_CODE = "Nobody at MusTech will ever ask you for this code.";
const FOOT_NO_LINK = "This email has no sign-in link on purpose. Type the address yourself.";
const COMPANY = "MusTech Group Pte. Ltd., Singapore";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** The payload, or null when it is not the shape the sign-in service documents. */
export function parsePayload(body: string): HookPayload | null {
  let v: unknown;
  try {
    v = JSON.parse(body);
  } catch (err) {
    // Not JSON: the caller answers 400 and reports "hook_bad_payload".
    void err;
    return null;
  }
  const o = v as Partial<HookPayload> | null;
  if (!o || typeof o !== "object" || !o.user || typeof o.user !== "object") return null;
  if (!o.email_data || typeof o.email_data !== "object") return null;
  if (typeof o.email_data.email_action_type !== "string") return null;
  return o as HookPayload;
}

interface Letter {
  subject: string;
  heading: string;
  /** Lines above the code (or the whole letter, for a notice). */
  lines: string[];
  code: string | null;
  /** Lines below the code. */
  after: string[];
}

const P = "margin:0 0 14px;font-size:16px;line-height:1.6;color:#233219;";

function html(l: Letter): string {
  // Mail programs turn a bare address into a link of their own, which would sit oddly above "this email has
  // no sign-in link" (S2K-10, R2K-04). The dot and the slash are each put in a span of their own to break
  // the pattern they look for; the address still reads, copies, and types as plain text. Not yet checked in
  // a real Gmail or Apple Mail inbox: the first live run does that.
  const para = (s: string) => `<p style="${P}">${esc(s).split(ACCOUNT_ADDRESS).join(ADDRESS_HTML)}</p>`;
  const code = l.code
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:22px 0 22px;">` +
      `<tr><td style="border-top:1px solid #dcd9cb;border-bottom:1px solid #dcd9cb;padding:20px 0;">` +
      `<span style="font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:34px;line-height:1;font-weight:600;letter-spacing:8px;color:#233219;">${esc(l.code)}</span>` +
      `</td></tr></table>`
    : "";
  const foot = [l.code ? FOOT_CODE : FOOT_NO_LINK, COMPANY].map(esc).join("<br>");
  return (
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light only"><title>${esc(l.subject)}</title></head>` +
    `<body style="margin:0;padding:0;background:#fdfaf0;">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fdfaf0;">` +
    `<tr><td style="padding:36px 24px 44px;">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:480px;">` +
    `<tr><td style="font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;">` +
    `<img src="${EMBLEM}" width="50" height="36" alt="MusTech" style="display:block;border:0;width:50px;height:36px;margin:0 0 28px;">` +
    `<h1 style="margin:0 0 18px;font-family:'Lao MN','Iowan Old Style',Georgia,serif;font-size:26px;line-height:1.25;font-weight:400;color:#233219;">${esc(l.heading)}</h1>` +
    l.lines.map(para).join("") +
    code +
    l.after.map(para).join("") +
    `<p style="margin:30px 0 0;padding-top:16px;border-top:1px solid #dcd9cb;font-size:13px;line-height:1.6;color:#4d5a45;">${foot}</p>` +
    `</td></tr></table></td></tr></table></body></html>`
  );
}

function text(l: Letter): string {
  return [
    l.heading,
    "",
    ...l.lines,
    ...(l.code ? ["", `Your code: ${l.code}`, ""] : []),
    ...l.after,
    "",
    l.code ? FOOT_CODE : FOOT_NO_LINK,
    COMPANY,
  ].join("\n");
}

function render(l: Letter): Rendered {
  // A subject is one line of plain words: nothing typed by a person reaches it.
  return { subject: l.subject, text: text(l), html: html(l) };
}

const IGNORE = "If you did not ask for this, ignore this email. Your account stays as it is.";
const LASTS = "It works once, for one hour.";

const codeLetters: Record<string, Omit<Letter, "code">> = {
  signup: {
    subject: "Your MusTech account code",
    heading: "Confirm your email",
    lines: ["Type this code on the page where you made your MusTech account."],
    after: [LASTS, "If you did not make an account, ignore this email. No account is opened without the code."],
  },
  recovery: {
    subject: "Your code to choose a new password",
    heading: "Choose a new password",
    lines: ["Type this code on the page where you asked to reset your MusTech account password."],
    after: [LASTS, IGNORE],
  },
  magiclink: {
    subject: "Your MusTech account sign-in code",
    heading: "Your sign-in code",
    lines: ["Type this code on the MusTech account sign-in page."],
    // S2K-10: anyone can ask for this email for any address, so it must not say a password was taken.
    // R2K-07: calm for one stray email, with something to do if they keep coming.
    after: [LASTS, `If you are not signing in just now, you can ignore this email. If several of these arrive that you did not ask for, change your password at ${ACCOUNT_ADDRESS}.`],
  },
  reauthentication: {
    subject: "Your MusTech account code",
    heading: "Confirm it is you",
    lines: ["Type this code on the MusTech account page to confirm the change you are making."],
    after: [LASTS, `If you are not making a change, go to ${ACCOUNT_ADDRESS} and change your password.`],
  },
};

const NOTICE_TAIL = `If this was you, there is nothing to do. If not, go to ${ACCOUNT_ADDRESS} and choose a new password with "Forgot password".`;

const notices: Record<string, { subject: string; heading: string; line: string }> = {
  password_changed_notification: {
    subject: "Your MusTech account password was changed",
    heading: "Your password was changed",
    line: "The password for your MusTech account was just changed.",
  },
};

const isCode = (t: string | undefined): t is string => typeof t === "string" && /^\d{6}$/.test(t);

/** The kinds this server writes an email for. Anything else is reported, never guessed at. */
export function knownKind(type: string): boolean {
  return Object.hasOwn(codeLetters, type) || Object.hasOwn(notices, type);
}

/**
 * The emails one hook call asks for: none or one. An unknown kind, a missing address, or a code that is not
 * six digits returns [] and the route reports it, so the person is never sent a letter with a hole in it.
 *
 * Changing the account's email is not built yet, so "email_change" and "email_changed_notification" are
 * unknown kinds here on purpose (review S2K-01, S2K-10). When it is built: with both addresses confirming,
 * the sign-in service's `token` belongs to the CURRENT address and `token_new` to the NEW one (only the two
 * hashes are named the other way round); check that against its documentation again at that time.
 */
export function planEmails(p: HookPayload): AccountEmail[] {
  const type = p.email_data.email_action_type ?? "";
  const email = (p.user.email ?? "").trim();
  if (!EMAIL_RE.test(email)) return [];
  if (Object.hasOwn(codeLetters, type)) {
    return isCode(p.email_data.token) ? [{ to: email, rendered: render({ ...codeLetters[type], code: p.email_data.token }) }] : [];
  }
  if (Object.hasOwn(notices, type)) {
    const n = notices[type];
    return [{ to: email, rendered: render({ subject: n.subject, heading: n.heading, lines: [n.line, NOTICE_TAIL], code: null, after: [] }) }];
  }
  return [];
}

/** Sample letters for the local preview (demo mode only). The code is the demo code. */
export function sampleEmail(kind: string): Rendered | null {
  const out = planEmails({
    user: { email: "nurul.huda@example.test" },
    email_data: { token: "123456", email_action_type: kind },
  });
  return out[0]?.rendered ?? null;
}

export const SAMPLE_KINDS = [...Object.keys(codeLetters), ...Object.keys(notices)];
