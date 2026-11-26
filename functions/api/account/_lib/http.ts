// Answers, cookies, and the CSRF guard. Every answer is JSON with Cache-Control: no-store.

export const COOKIE_ACCESS = "mt_at";
export const COOKIE_REFRESH = "mt_rt";
export const COOKIE_LAST = "mt_last";
export const CSRF_HEADER = "X-Requested-With";
export const CSRF_VALUE = "mustech-account";

/** The refresh token lives for 30 days on this device; the sign-in service may end the session sooner. */
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;
const LAST_MAX_AGE = 365 * 24 * 60 * 60;

export type ErrorCode =
  | "bad_request"
  | "forbidden"
  | "not_found"
  | "method_not_allowed"
  | "weak_password"
  | "wrong_code"
  | "wrong_password"
  | "rate_limited"
  | "signed_out"
  | "holds_notice"
  | "too_late"
  | "unavailable";

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  method_not_allowed: 405,
  weak_password: 400,
  wrong_code: 400,
  wrong_password: 401,
  rate_limited: 429,
  signed_out: 401,
  holds_notice: 409,
  too_late: 409,
  unavailable: 503,
};

/** Plain British English for the page. No address, no reason that tells a stranger whether an account exists. */
export const MESSAGES: Record<ErrorCode, string> = {
  bad_request: "Something in the form is missing or not in the right shape. Please check it and try again.",
  forbidden: "This request did not come from the account page, so it was not accepted.",
  not_found: "We could not find that.",
  method_not_allowed: "This address does not accept that kind of request.",
  weak_password:
    "Choose a longer password, at least 10 characters, that has not appeared in a known leak of passwords.",
  wrong_code: "That code is not right, or it has run out. Check the newest email we sent you.",
  wrong_password: "That email and password do not match. Check both and try again.",
  rate_limited: "Too many tries for now. Please wait a little, then try again.",
  signed_out: "You are signed out. Please sign in again.",
  holds_notice:
    "You look after a family notice. Before your account goes, hand the notice to someone in the family, or close it.",
  too_late: "The deletion has gone too far to stop.",
  unavailable: "The account service is not answering just now. Please try again in a few minutes.",
};

export class Answer {
  readonly headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  status: number;
  body: Record<string, unknown>;
  constructor(status: number, body: Record<string, unknown>) {
    this.status = status;
    this.body = body;
  }

  setCookie(value: string): this {
    this.headers.append("Set-Cookie", value);
    return this;
  }

  toResponse(): Response {
    return new Response(JSON.stringify(this.body), { status: this.status, headers: this.headers });
  }
}

export function ok(body: Record<string, unknown> = {}): Answer {
  return new Answer(200, { ok: true, ...body });
}

export function fail(code: ErrorCode, extra: Record<string, unknown> = {}): Answer {
  const a = new Answer(STATUS[code], { ok: false, error: code, message: MESSAGES[code], ...extra });
  if (code === "rate_limited") {
    const wait = Math.max(1, Math.ceil(Number(extra.retry_after_seconds) || 60));
    a.body.retry_after_seconds = wait;
    a.headers.set("Retry-After", String(wait));
  }
  return a;
}

function cookie(name: string, value: string, path: string, maxAge: number, httpOnly: boolean): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    `Max-Age=${maxAge}`,
    httpOnly ? "HttpOnly" : "",
    "Secure",
    "SameSite=Lax",
  ]
    .filter(Boolean)
    .join("; ");
}

/** The session: access token on path /, refresh token on path /api/account. Both HttpOnly, Secure, Lax. */
export function setSessionCookies(a: Answer, s: { access_token: string; refresh_token: string; expires_in: number }) {
  const atAge = Math.max(60, Math.floor(s.expires_in || 3600));
  a.setCookie(cookie(COOKIE_ACCESS, s.access_token, "/", atAge, true));
  a.setCookie(cookie(COOKIE_REFRESH, s.refresh_token, "/api/account", REFRESH_MAX_AGE, true));
}

export function clearSessionCookies(a: Answer) {
  a.setCookie(cookie(COOKIE_ACCESS, "", "/", 0, true));
  a.setCookie(cookie(COOKIE_REFRESH, "", "/api/account", 0, true));
}

/**
 * "Last used" on this device only. Not HttpOnly, because the sign-in page (signed out, static) reads it to
 * show the line; it holds only the word "password" or "code", never anything about the account.
 */
export function setLastUsed(a: Answer, method: "password" | "code") {
  a.setCookie(cookie(COOKIE_LAST, method, "/", LAST_MAX_AGE, false));
}

export function readCookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = req.headers.get("Cookie");
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k || k in out) continue;
    try {
      out[k] = decodeURIComponent(v);
    } catch (err) {
      // A cookie that is not valid percent-encoding is kept as sent; the service then refuses it.
      void err;
      out[k] = v;
    }
  }
  return out;
}

/**
 * CSRF guard for every state-changing call: the custom header, and same origin. A browser always sends
 * Origin on a POST from fetch(); where it is absent, Sec-Fetch-Site must say same-origin.
 */
export function csrfOk(req: Request): boolean {
  if (req.headers.get(CSRF_HEADER) !== CSRF_VALUE) return false;
  const self = new URL(req.url).origin;
  const origin = req.headers.get("Origin");
  if (origin) return origin === self;
  return req.headers.get("Sec-Fetch-Site") === "same-origin";
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  const type = req.headers.get("Content-Type") || "";
  if (!type.toLowerCase().startsWith("application/json")) return null;
  const text = await req.text();
  if (text.length > 8192) return null;
  if (text.trim() === "") return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch (err) {
    // Malformed JSON is the caller's mistake: answered as bad_request by the router, not a service failure.
    void err;
    return null;
  }
}
