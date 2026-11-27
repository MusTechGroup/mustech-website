// The routes of /api/account/*. One router; the same logic runs in demo and real mode, only the backend,
// the limiter, the reporter, and the leak check differ. Contract: MusTech-Core/docs/account-stage3/BUILD_SLICE_1.md

import { emailKey, emailNetworkKey, unverifiedExp } from "./crypto.ts";
import { toDevices } from "./devices.ts";
import {
  Answer,
  COOKIE_ACCESS,
  COOKIE_REFRESH,
  clearSessionCookies,
  csrfOk,
  fail,
  ok,
  readCookies,
  readJson,
  setLastUsed,
  setSessionCookies,
} from "./http.ts";
import { networkOf } from "./network.ts";
import type { AuthOutcome, Deps, Session } from "./types.ts";

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 72; // the sign-in service hashes with bcrypt, which reads 72 bytes at most

/** A failure of a service this piece depends on. Reported once at the top, answered as `unavailable`. */
export class ServiceError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
    this.name = "ServiceError";
  }
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function str(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function emailOf(v: unknown): string | null {
  const s = str(v)?.trim();
  return s && s.length <= 254 && EMAIL.test(s) ? s : null;
}

function codeOf(v: unknown): string | null {
  const s = str(v)?.replace(/\s+/g, "");
  return s && /^[0-9]{6}$/.test(s) ? s : null;
}

function failedCode(r: AuthOutcome<unknown>): string {
  return r.kind === "failed" ? r.code : `unexpected_${r.kind}`;
}

/** "weak", "too_long", or "ok". A failed leak check never blocks: it is reported, and length decides. */
async function passwordVerdict(deps: Deps, password: string): Promise<"weak" | "too_long" | "ok"> {
  if ([...password].length < MIN_PASSWORD) return "weak";
  if (new TextEncoder().encode(password).length > MAX_PASSWORD) return "too_long";
  const leaked = await deps.leaks.isLeaked(password);
  return leaked === true ? "weak" : "ok";
}

async function networkKey(req: Request, deps: Deps, email: string): Promise<string> {
  const net = networkOf(req.headers.get("CF-Connecting-IP"));
  if (!net) await deps.reporter.report("network_missing", { step: "sign_in_net" });
  return emailNetworkKey(deps.pepper, email, net ?? "none");
}

/**
 * Clears a count after a sign-in, a code, or a reset has ALREADY succeeded (review S2K-11). If the clearing
 * fails, the success stands: the person is not turned away and a used code is not wasted. The count then
 * runs out with its window, and the failure is reported.
 */
async function clearAfterSuccess(deps: Deps, kind: "sign_in_net" | "code", key: string, route: string): Promise<void> {
  try {
    await deps.limiter.clear(kind, key);
  } catch (err) {
    const reason = err instanceof Error && "code" in err && typeof (err as { code: unknown }).code === "string" ? (err as { code: string }).code : "exception";
    await deps.reporter.report("attempt_clear_failed", { route, kind, reason });
  }
}

function rateLimited(wait: number): Answer {
  return fail("rate_limited", { retry_after_seconds: wait });
}

/**
 * Runs `call` with the person's access token, refreshing once when the token is missing, near its end, or
 * refused. Returns null when there is no live session (the caller answers signed_out).
 */
async function authed<T>(
  req: Request,
  deps: Deps,
  call: (token: string) => Promise<T>,
  refused: (v: T) => boolean,
): Promise<{ value: T; token: string; refreshed: Session | null } | null> {
  const c = readCookies(req);
  const at = c[COOKIE_ACCESS];
  const rt = c[COOKIE_REFRESH];
  if (at) {
    const exp = unverifiedExp(at);
    if (exp === null || exp * 1000 > deps.now().getTime() + 30_000) {
      const v = await call(at);
      if (!refused(v)) return { value: v, token: at, refreshed: null };
    }
  }
  if (!rt) return null;
  const r = await deps.backend.refresh(rt);
  if (r.kind === "failed" || r.kind === "rate_limited") throw new ServiceError(r.kind === "failed" ? r.code : "auth_rate_limited");
  if (r.kind !== "ok") return null;
  const v = await call(r.value.access_token);
  if (refused(v)) return null;
  return { value: v, token: r.value.access_token, refreshed: r.value };
}

const isUnauthorised = (v: { kind: string }) => v.kind === "unauthorised" || v.kind === "signed_out";

function signedOut(): Answer {
  const a = fail("signed_out");
  clearSessionCookies(a);
  return a;
}

function withRefresh(a: Answer, refreshed: Session | null): Answer {
  if (refreshed) setSessionCookies(a, refreshed);
  return a;
}

// ---------------------------------------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------------------------------------

async function signUp(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const name = str(body.name)?.trim();
  const email = emailOf(body.email);
  const password = str(body.password);
  if (!name || name.length > 100 || !email || password === null) return fail("bad_request");

  const verdict = await passwordVerdict(deps, password);
  if (verdict === "weak") return fail("weak_password");
  if (verdict === "too_long") return fail("bad_request");

  // S2-11: from here on the answer is the same whether or not the address has an account.
  const same = () => ok({ next: "confirm" });
  const limit = await deps.limiter.note("sign_up", await emailKey(deps.pepper, email));
  if (!limit.allowed) return same(); // past the limit: no email goes, the answer does not change

  const r = await deps.backend.signUp(email, password, name, req.headers.get("User-Agent") ?? "");
  switch (r.kind) {
    case "ok":
      return same();
    case "weak_password":
      return fail("weak_password");
    case "rate_limited":
      await deps.reporter.report("auth_rate_limited", { route: "sign_up" });
      return same();
    case "failed":
      if (r.code === "user_exists") return same();
      throw new ServiceError(r.code);
    default:
      throw new ServiceError(failedCode(r));
  }
}

async function confirm(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const email = emailOf(body.email);
  if (!email || str(body.code) === null) return fail("bad_request");
  const code = codeOf(body.code);
  if (!code) return fail("wrong_code"); // cannot be right; no try is used up
  const key = await emailKey(deps.pepper, email);
  const limit = await deps.limiter.note("code", key);
  if (!limit.allowed) return rateLimited(limit.wait_seconds);

  const r = await deps.backend.verifyEmailCode(email, code, req.headers.get("User-Agent") ?? "");
  if (r.kind === "ok") {
    await clearAfterSuccess(deps, "code", key, "confirm");
    const a = ok();
    setSessionCookies(a, r.value);
    setLastUsed(a, "code");
    return a;
  }
  if (r.kind === "wrong_code" || r.kind === "unauthorised" || r.kind === "invalid_credentials") return fail("wrong_code");
  if (r.kind === "rate_limited") {
    await deps.reporter.report("auth_rate_limited", { route: "confirm" });
    return rateLimited(60);
  }
  throw new ServiceError(failedCode(r));
}

async function signIn(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const email = emailOf(body.email);
  const password = str(body.password);
  if (!email || !password) return fail(email && password === "" ? "wrong_password" : "bad_request");

  const netKey = await networkKey(req, deps, email);
  const limit = await deps.limiter.note("sign_in_net", netKey);
  if (!limit.allowed) return rateLimited(limit.wait_seconds);

  const key = await emailKey(deps.pepper, email);
  const r = await deps.backend.passwordGrant(email, password, req.headers.get("User-Agent") ?? "");

  if (r.kind === "invalid_credentials") {
    // R2-10: counted only AFTER the sign-in service refused. Its answer refuses nothing.
    await deps.limiter.note("sign_in_fail", key);
    return fail("wrong_password"); // the same answer for an address with no account
  }
  if (r.kind === "email_not_confirmed") {
    // The right password for an account whose email was never confirmed: send a fresh code, finish on /confirm.
    await clearAfterSuccess(deps, "sign_in_net", netKey, "sign_in_unconfirmed");
    const cap = await deps.limiter.note("sign_up", key);
    // R2K-03: past the cap no email goes, so say "wait" rather than send the person to look for one.
    if (!cap.allowed) return rateLimited(cap.wait_seconds);
    {
      // S2K-06: the password was right, so there is nothing to hide here. If the code email did not go, say
      // so ("try again in a few minutes") instead of sending the person to wait for it.
      const s = await deps.backend.resendSignUpCode(email);
      if (s.kind === "rate_limited") {
        await deps.reporter.report("auth_rate_limited", { route: "sign_in_unconfirmed" });
        return rateLimited(60);
      }
      if (s.kind !== "ok") throw new ServiceError(failedCode(s));
    }
    return ok({ next: "confirm" });
  }
  if (r.kind === "rate_limited") {
    await deps.reporter.report("auth_rate_limited", { route: "sign_in" });
    return rateLimited(60);
  }
  if (r.kind !== "ok") throw new ServiceError(failedCode(r));

  await clearAfterSuccess(deps, "sign_in_net", netKey, "sign_in");
  const demoSecond = deps.backend.demo && /\+second@/i.test(email);
  if (demoSecond || (await deps.limiter.reached("sign_in_fail", key))) {
    // Several networks are guessing at this address: the password alone is not enough. The session just made
    // is ended at once and never reaches the browser; an email code finishes the sign-in on /confirm.
    const out = await deps.backend.logout(r.value.access_token);
    if (out.kind !== "ok") await deps.reporter.report("second_step_logout_failed", { reason: failedCode(out) });
    const sent = await deps.backend.sendSignInCode(email);
    if (sent.kind === "rate_limited") {
      await deps.reporter.report("auth_rate_limited", { route: "sign_in_second_step" });
      return rateLimited(60);
    }
    if (sent.kind !== "ok") throw new ServiceError(failedCode(sent));
    return ok({ next: "second_step" });
  }
  const a = ok({ method: "password" });
  setSessionCookies(a, r.value);
  setLastUsed(a, "password");
  return a;
}

async function resetRequest(_req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const email = emailOf(body.email);
  if (!email) return fail("bad_request");
  const limit = await deps.limiter.note("reset", await emailKey(deps.pepper, email));
  if (limit.allowed) {
    const r = await deps.backend.sendReset(email);
    if (r.kind === "rate_limited") await deps.reporter.report("auth_rate_limited", { route: "reset_request" });
    else if (r.kind !== "ok") await deps.reporter.report("reset_send_failed", { reason: failedCode(r) });
  }
  // Always the same answer: past the limit, not an account, or an email that failed to go. Saying "the email
  // failed" would tell a stranger the address has an account (an email is only tried for one that does), so
  // the failure is reported instead, and the page tells everyone to ask again if nothing arrives (S2K-06).
  return ok();
}

async function resetConfirm(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const email = emailOf(body.email);
  const password = str(body.password);
  if (!email || password === null || str(body.code) === null) return fail("bad_request");
  const verdict = await passwordVerdict(deps, password);
  if (verdict === "weak") return fail("weak_password"); // checked first, so a weak password uses no code try
  if (verdict === "too_long") return fail("bad_request");
  const code = codeOf(body.code);
  if (!code) return fail("wrong_code");

  const key = await emailKey(deps.pepper, email);
  const limit = await deps.limiter.note("code", key);
  if (!limit.allowed) return rateLimited(limit.wait_seconds);

  const r = await deps.backend.verifyResetCode(email, code, req.headers.get("User-Agent") ?? "");
  if (r.kind === "wrong_code" || r.kind === "unauthorised" || r.kind === "invalid_credentials") return fail("wrong_code");
  if (r.kind === "rate_limited") {
    await deps.reporter.report("auth_rate_limited", { route: "reset_confirm" });
    return rateLimited(60);
  }
  if (r.kind !== "ok") throw new ServiceError(failedCode(r));
  await clearAfterSuccess(deps, "code", key, "reset_confirm");

  const set = await deps.backend.setPassword(r.value.access_token, password, deps.now().toISOString());
  if (set.kind !== "ok") {
    // The code is used up but the password was not saved: end that session, so nobody is left signed in
    // with the old password still in place.
    const out = await deps.backend.logout(r.value.access_token);
    if (out.kind !== "ok") await deps.reporter.report("reset_logout_failed", { reason: failedCode(out) });
    if (set.kind === "weak_password" || (set.kind === "failed" && set.code === "auth_same_password")) return fail("weak_password");
    throw new ServiceError(failedCode(set));
  }
  const a = ok();
  setSessionCookies(a, r.value);
  setLastUsed(a, "code");
  return a;
}

async function signOut(req: Request, deps: Deps): Promise<Answer> {
  const done = await authed(req, deps, (t) => deps.backend.logout(t), isUnauthorised);
  if (done && done.value.kind !== "ok") await deps.reporter.report("sign_out_failed", { reason: failedCode(done.value) });
  const a = ok();
  clearSessionCookies(a);
  return a;
}

async function me(req: Request, deps: Deps): Promise<Answer> {
  const got = await authed(req, deps, (t) => deps.backend.getUser(t), isUnauthorised);
  if (!got) return signedOut();
  const u = got.value;
  if (u.kind !== "ok") throw new ServiceError(failedCode(u));
  const first = (u.value.name ?? u.value.email).trim().charAt(0).toUpperCase();
  const extras = deps.backend.extras(got.token);
  return withRefresh(
    ok({
      name: u.value.name,
      email: u.value.email,
      initial: first || null,
      password_changed_at: u.value.password_changed_at,
      notices: extras.notices,
      jumpstart: extras.jumpstart,
    }),
    got.refreshed,
  );
}

async function devices(req: Request, deps: Deps): Promise<Answer> {
  const got = await authed(req, deps, (t) => deps.backend.listSessions(t), isUnauthorised);
  if (!got) return signedOut();
  if (got.value.kind !== "ok") throw new ServiceError(failedCode(got.value));
  return withRefresh(ok({ devices: toDevices(got.value.value) }), got.refreshed);
}

async function devicesSignOut(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const id = str(body.id);
  const allOthers = body.all_others === true;
  if (allOthers === !!id || (id && !UUID.test(id))) return fail("bad_request");

  const got = await authed(req, deps, (t) => deps.backend.listSessions(t), isUnauthorised);
  if (!got) return signedOut();
  if (got.value.kind !== "ok") throw new ServiceError(failedCode(got.value));
  const rows = got.value.value;

  const targets = allOthers ? rows.filter((r) => !r.is_current).map((r) => r.session_id) : [id!.toLowerCase()];
  let signedOutHere = false;
  for (const sid of targets) {
    const r = await deps.backend.revokeSession(got.token, sid);
    if (r.kind === "unauthorised") return signedOut();
    if (r.kind !== "ok") throw new ServiceError(failedCode(r));
    if (!r.value && !allOthers) return withRefresh(fail("not_found"), got.refreshed);
    if (rows.some((row) => row.session_id === sid && row.is_current)) signedOutHere = true;
  }
  const a = ok();
  if (signedOutHere) clearSessionCookies(a);
  else withRefresh(a, got.refreshed);
  return a;
}

async function deleteAccount(req: Request, deps: Deps, body: Record<string, unknown>): Promise<Answer> {
  const password = str(body.password);
  if (password === null) return fail("bad_request");
  const got = await authed(req, deps, (t) => deps.backend.getUser(t), isUnauthorised);
  if (!got) return signedOut();
  if (got.value.kind !== "ok") throw new ServiceError(failedCode(got.value));
  const email = got.value.value.email;
  if (!password) return withRefresh(fail("wrong_password"), got.refreshed);

  // The password check is a sign-in, so the same limits apply to it.
  const netKey = await networkKey(req, deps, email);
  const limit = await deps.limiter.note("sign_in_net", netKey);
  if (!limit.allowed) return withRefresh(rateLimited(limit.wait_seconds), got.refreshed);
  const check = await deps.backend.passwordGrant(email, password, req.headers.get("User-Agent") ?? "");
  if (check.kind === "invalid_credentials") {
    await deps.limiter.note("sign_in_fail", await emailKey(deps.pepper, email));
    return withRefresh(fail("wrong_password"), got.refreshed);
  }
  if (check.kind === "rate_limited") {
    await deps.reporter.report("auth_rate_limited", { route: "delete" });
    return withRefresh(rateLimited(60), got.refreshed);
  }
  if (check.kind !== "ok") throw new ServiceError(failedCode(check));
  // R2K-01: a failure to clear must not skip the logout below and leave the check's session behind.
  await clearAfterSuccess(deps, "sign_in_net", netKey, "delete");
  // The check made a second session; end it at once so it never shows as a device.
  const out = await deps.backend.logout(check.value.access_token);
  if (out.kind !== "ok") await deps.reporter.report("delete_check_logout_failed", { reason: failedCode(out) });

  const demoCase = deps.backend.demo ? str(body.demo_case) : null;
  const d = await deps.backend.requestDeletion(got.token, demoCase);
  switch (d.kind) {
    case "requested":
      return withRefresh(ok({ state: "requested" }), got.refreshed);
    case "waiting":
      return withRefresh(ok({ state: "waiting", closes_at: d.closes_at }), got.refreshed);
    case "holds_notice":
      return withRefresh(fail("holds_notice"), got.refreshed);
    case "signed_out":
      return signedOut();
    default:
      throw new ServiceError(d.code);
  }
}

async function deleteCancel(req: Request, deps: Deps): Promise<Answer> {
  const got = await authed(req, deps, (t) => deps.backend.cancelDeletion(t), isUnauthorised);
  if (!got) return signedOut();
  const v = got.value;
  if (v.kind === "cancelled") return withRefresh(ok(), got.refreshed);
  if (v.kind === "not_found") return withRefresh(fail("not_found"), got.refreshed);
  if (v.kind === "too_late") return withRefresh(fail("too_late"), got.refreshed);
  throw new ServiceError(v.kind === "failed" ? v.code : "cancel_unexpected");
}

// ---------------------------------------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------------------------------------

type Handler = (req: Request, deps: Deps, body: Record<string, unknown>) => Promise<Answer>;

const ROUTES: Record<string, { method: "GET" | "POST"; body: boolean; run: Handler }> = {
  "sign-up": { method: "POST", body: true, run: signUp },
  confirm: { method: "POST", body: true, run: confirm },
  "sign-in": { method: "POST", body: true, run: signIn },
  "reset/request": { method: "POST", body: true, run: resetRequest },
  "reset/confirm": { method: "POST", body: true, run: resetConfirm },
  "sign-out": { method: "POST", body: false, run: (r, d) => signOut(r, d) },
  me: { method: "GET", body: false, run: (r, d) => me(r, d) },
  devices: { method: "GET", body: false, run: (r, d) => devices(r, d) },
  "devices/sign-out": { method: "POST", body: true, run: devicesSignOut },
  delete: { method: "POST", body: true, run: deleteAccount },
  "delete/cancel": { method: "POST", body: false, run: (r, d) => deleteCancel(r, d) },
};

export function routeName(url: string): string {
  return new URL(url).pathname.replace(/^\/api\/account\/?/, "").replace(/\/+$/, "");
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const name = routeName(req.url);
  const route = ROUTES[name];
  if (!route) return fail("not_found").toResponse();
  if (req.method !== route.method) {
    const a = fail("method_not_allowed");
    a.headers.set("Allow", route.method);
    return a.toResponse();
  }
  if (route.method === "POST" && !csrfOk(req)) return fail("forbidden").toResponse();
  let body: Record<string, unknown> = {};
  if (route.body) {
    const parsed = await readJson(req);
    if (!parsed) return fail("bad_request").toResponse();
    body = parsed;
  }
  try {
    return (await route.run(req, deps, body)).toResponse();
  } catch (err) {
    const code =
      err instanceof Error && "code" in err && typeof (err as { code: unknown }).code === "string"
        ? (err as { code: string }).code
        : err instanceof Error
          ? `exception_${err.name}`
          : "exception";
    await deps.reporter.report(code, { route: name.replace(/\//g, "_") || "root" });
    return fail("unavailable").toResponse();
  }
}
