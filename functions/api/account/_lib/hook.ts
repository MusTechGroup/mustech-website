// The Send Email hook: the sign-in service calls POST /api/account/hooks/send-email instead of sending an
// email itself, and this server writes and sends the MusTech account's own letter (emails.ts).
//
// The call is signed the Standard Webhooks way (https://www.standardwebhooks.com): the secret is
// "v1,whsec_<base64>", and the header webhook-signature holds "v1,<base64 HMAC-SHA256>" entries over
// "<webhook-id>.<webhook-timestamp>.<raw body>". The check is the one tarabase-backend/src/lib/auth-email.ts
// has run since 3 November 2026, copied here because the two products do not share code.
//
// Sending goes through Cloudflare Email Service's REST call, as Saalihat-Pipeline's jumpstart-welcome does.
// The sender must be on send.mustechgroup.com: the root domain's mail is Google's, and Cloudflare refuses it.
//
// Nothing here logs an address, a code, or a body. A failure is reported by a short code word.

import { esc, knownKind, parsePayload, planEmails, sampleEmail, SAMPLE_KINDS, type AccountEmail } from "./emails.ts";
import { logLine } from "./report.ts";
import type { Env, Reporter } from "./types.ts";

/** How old a signed call may be, either way, in seconds (the Standard Webhooks default). */
export const HOOK_TOLERANCE_SECONDS = 5 * 60;
/** The sign-in service waits 5 seconds for the hook; the send must give up before that. */
const SEND_TIMEOUT_MS = 3500;
const MAX_BODY_BYTES = 64 * 1024;
export const DEFAULT_FROM = "account@send.mustechgroup.com";
const FROM_NAME = "MusTech account";

const enc = new TextEncoder();

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> | null {
  try {
    const std = b64.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(std + "=".repeat((4 - (std.length % 4)) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch (err) {
    // Not base64: there is no key, so the signature check answers false.
    void err;
    return null;
  }
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Equal length and content, in time that does not depend on where they differ. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface HookHeaders {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
}

/** Whether the sign-in service signed this exact body, recently. */
export async function verifyHook(secret: string | undefined, h: HookHeaders, body: string, nowSeconds: number): Promise<boolean> {
  if (!secret || !h.id || !h.timestamp || !h.signature) return false;
  const keyBytes = b64ToBytes(secret.trim().replace(/^v1,/, "").replace(/^whsec_/, ""));
  if (!keyBytes || keyBytes.length < 16) return false;
  if (!/^\d{1,12}$/.test(h.timestamp)) return false;
  if (Math.abs(nowSeconds - Number(h.timestamp)) > HOOK_TOLERANCE_SECONDS) return false;
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${h.id}.${h.timestamp}.${body}`)));
  const expected = bytesToB64(mac);
  // Several signatures may be sent while a secret is being changed: any one may match.
  let ok = false;
  for (const part of h.signature.split(" ")) {
    const [version, sig] = part.split(",", 2);
    if (version === "v1" && sig && sameText(sig, expected)) ok = true;
  }
  return ok;
}

export type SendResult = { kind: "sent" } | { kind: "failed"; code: string };
export type Sender = (mail: AccountEmail) => Promise<SendResult>;

export function cloudflareSender(accountId: string, token: string, from: string, fetchFn: typeof fetch): Sender {
  return async (mail) => {
    try {
      const res = await fetchFn(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: { address: from, name: FROM_NAME },
          to: [mail.to],
          subject: mail.rendered.subject,
          text: mail.rendered.text,
          html: mail.rendered.html,
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      // The answer's body is not read into any log: it may repeat the address.
      return res.ok ? { kind: "sent" } : { kind: "failed", code: `email_http_${res.status}` };
    } catch (err) {
      return { kind: "failed", code: err instanceof Error && err.name === "TimeoutError" ? "email_timeout" : "email_unreachable" };
    }
  };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
/** The shape the sign-in service reads when a hook refuses. The message is for its log, never for a person. */
const refuse = (status: number, message: string) => json(status, { error: { http_code: status, message } });

export interface HookDeps {
  secret: string | undefined;
  send: Sender | null;
  reporter: Reporter;
  now: () => Date;
}

export async function handleHook(req: Request, d: HookDeps): Promise<Response> {
  if (req.method !== "POST") return refuse(405, "method_not_allowed");
  const body = await req.text();
  if (body.length > MAX_BODY_BYTES) return refuse(413, "too_large");
  const ok = await verifyHook(
    d.secret,
    { id: req.headers.get("webhook-id"), timestamp: req.headers.get("webhook-timestamp"), signature: req.headers.get("webhook-signature") },
    body,
    Math.floor(d.now().getTime() / 1000),
  );
  if (!ok) {
    // Not reported to the database: anyone on the internet can post here, and a stranger must not be able
    // to fill the log. The console line is enough to see a wrong secret during set-up.
    logLine("warn", "hook_signature_refused", { secret_set: Boolean(d.secret) });
    return refuse(401, "signature_not_valid");
  }
  const payload = parsePayload(body);
  if (!payload) {
    await d.reporter.report("hook_bad_payload", {});
    return refuse(400, "bad_payload");
  }
  const kind = payload.email_data.email_action_type ?? "";
  const kindCode = /^[a-z_]{1,40}$/.test(kind) ? kind : "unreadable";
  const mails = planEmails(payload);
  if (mails.length === 0) {
    // An email kind this server does not write, or a letter that would have a hole in it. Refused, so the
    // person sees "try again" on the page instead of waiting for an email that never comes.
    await d.reporter.report(knownKind(kind) ? "hook_email_incomplete" : "hook_email_kind_unknown", { kind: kindCode });
    return refuse(422, "no_email_for_this_kind");
  }
  if (!d.send) {
    await d.reporter.report("hook_sender_not_configured", { kind: kindCode });
    return refuse(503, "sender_not_configured");
  }
  for (const mail of mails) {
    const r = await d.send(mail);
    if (r.kind !== "sent") {
      await d.reporter.report("hook_email_failed", { kind: kindCode, reason: r.code });
      return refuse(502, "email_not_sent");
    }
  }
  return json(200, {});
}

/** The sender, or null when its three settings are not all there. */
export function senderFor(env: Env, fetchFn: typeof fetch = fetch): Sender | null {
  const from = (env.ACCOUNT_EMAIL_FROM || DEFAULT_FROM).trim();
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_EMAIL_TOKEN) return null;
  if (!/^[^@\s]+@send\.mustechgroup\.com$/.test(from)) return null;
  return cloudflareSender(env.CLOUDFLARE_ACCOUNT_ID, env.CLOUDFLARE_EMAIL_TOKEN, from, fetchFn);
}

/** Demo mode only: the letters as a person would see them, for the founder to read on localhost. */
export function previewPage(url: URL): Response {
  const kind = url.searchParams.get("kind") ?? "";
  const sample = SAMPLE_KINDS.includes(kind) ? sampleEmail(kind) : null;
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" };
  if (sample && url.searchParams.get("raw") === "1") return new Response(sample.html, { headers });
  const links = SAMPLE_KINDS.map(
    (k) => `<a href="?kind=${esc(k)}" style="display:block;padding:6px 0;color:${k === kind ? "#233219" : "#05677b"};font-weight:${k === kind ? 600 : 400};">${esc(k.replace(/_/g, " "))}</a>`,
  ).join("");
  const frame = sample
    ? `<p style="margin:0 0 4px;"><b>From</b> ${esc(FROM_NAME)} &lt;${esc(DEFAULT_FROM)}&gt;</p><p style="margin:0 0 16px;"><b>Subject</b> ${esc(sample.subject)}</p>` +
      `<iframe title="Email" src="?kind=${esc(kind)}&amp;raw=1" style="width:100%;max-width:560px;height:620px;border:1px solid #dcd9cb;border-radius:10px;background:#fdfaf0;"></iframe>` +
      `<h2 style="font-size:15px;margin:28px 0 8px;">Plain-text copy</h2><pre style="white-space:pre-wrap;font:14px/1.6 ui-monospace,Menlo,monospace;margin:0;max-width:560px;">${esc(sample.text)}</pre>`
    : `<p>Pick an email on the left.</p>`;
  return new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MusTech account emails (preview)</title></head>` +
      `<body style="margin:0;background:#fffdf6;color:#233219;font:16px/1.6 'Plus Jakarta Sans',system-ui,sans-serif;">` +
      `<div style="display:flex;flex-wrap:wrap;gap:32px;padding:32px 24px;max-width:900px;">` +
      `<nav style="min-width:200px;"><h1 style="font:400 22px/1.3 'Lao MN',Georgia,serif;margin:0 0 6px;">Account emails</h1><p style="margin:0 0 14px;font-size:13px;color:#4d5a45;">Preview only. Nothing is sent.</p>${links}</nav>` +
      `<main style="flex:1;min-width:300px;">${frame}</main></div></body></html>`,
    { headers },
  );
}
