// The real backend: Supabase Auth (GoTrue) REST and PostgREST RPC on schema `identity`.
// Only the anon (publishable) key is used here, with the person's own token. The service-role key is never
// held by this server piece.

import { rpcReporter } from "./report.ts";
import type {
  AccountUser,
  AttemptAnswer,
  AttemptKind,
  AuthOutcome,
  Backend,
  CancelAnswer,
  DeletionAnswer,
  DeviceRow,
  Limiter,
  Reporter,
  Session,
} from "./types.ts";

export interface RealConfig {
  url: string;
  anonKey: string;
  serverKey: string;
  fetch: typeof fetch;
}

const TIMEOUT_MS = 8000;

function signal(): AbortSignal {
  return AbortSignal.timeout(TIMEOUT_MS);
}

/**
 * serverRpc(): the ONLY place that uses the account-server key (K9, settled 28 November 2026).
 *
 * The attempt limits and the failure log are reached through four functions in the schema `account_server`
 * (note_attempt, attempt_limit_reached, clear_attempts, report_failure). The call carries the publishable
 * key and no person's token, so the database sees the public role, and the header `x-mustech-server-key`
 * carries this server's own key. The database holds only the SHA-256 of that key and refuses the call
 * without it. The key opens these four functions and nothing else: it cannot act as a role, read a person,
 * or read the log. This server never holds the service-role key or a signing secret (rule 01).
 *
 * UNVERIFIED ON THE REAL PROJECT until the first live run: that the API layer accepts `apikey` alone for a
 * public-role call, and that `account_server` is in the exposed schemas.
 */
export function makeServerRpc(cfg: RealConfig) {
  // Called as a plain function, never as a method of cfg: Cloudflare's fetch throws "Illegal invocation"
  // (a TypeError) when its `this` is another object. Node allows it, so only the live run showed this.
  const fetchFn = cfg.fetch;
  return async function serverRpc(fn: string, args: Record<string, unknown>): Promise<Response> {
    return fetchFn(`${cfg.url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        "x-mustech-server-key": cfg.serverKey,
        "Content-Type": "application/json",
        "Content-Profile": "account_server",
        "Accept-Profile": "account_server",
      },
      body: JSON.stringify(args),
      signal: signal(),
    });
  };
}

export class LimiterError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
    this.name = "LimiterError";
  }
}

export function realLimiter(serverRpc: ReturnType<typeof makeServerRpc>): Limiter {
  async function call(fn: string, kind: AttemptKind, keyHash: string): Promise<unknown> {
    let res: Response;
    try {
      res = await serverRpc(fn, { p_kind: kind, p_key_hash: keyHash });
    } catch (err) {
      throw new LimiterError(err instanceof Error && err.name === "TimeoutError" ? "limiter_timeout" : "limiter_unreachable");
    }
    if (!res.ok) throw new LimiterError(`limiter_http_${res.status}`);
    return res.json();
  }
  return {
    async note(kind, keyHash): Promise<AttemptAnswer> {
      const v = (await call("note_attempt", kind, keyHash)) as Record<string, unknown> | null;
      if (!v || typeof v.allowed !== "boolean") throw new LimiterError("limiter_bad_answer");
      if (v.reason === "bad_request") throw new LimiterError("limiter_bad_request");
      return { allowed: v.allowed, wait_seconds: Number(v.wait_seconds) || 0 };
    },
    async reached(kind, keyHash) {
      const v = await call("attempt_limit_reached", kind, keyHash);
      if (typeof v !== "boolean") throw new LimiterError("limiter_bad_answer");
      return v;
    },
    async clear(kind, keyHash) {
      await call("clear_attempts", kind, keyHash);
    },
  };
}

export function realReporter(serverRpc: ReturnType<typeof makeServerRpc>): Reporter {
  return rpcReporter(serverRpc);
}

interface GoTrueError {
  error_code?: string;
  code?: string | number;
  error?: string;
}

/** Maps a GoTrue error answer to an outcome word. Never reads or keeps the message text. */
function mapError(status: number, body: GoTrueError | null): AuthOutcome<never> {
  const code = typeof body?.error_code === "string" ? body.error_code : typeof body?.code === "string" ? body.code : "";
  if (status === 429 || code.startsWith("over_")) return { kind: "rate_limited" };
  if (code === "invalid_credentials" || body?.error === "invalid_grant") return { kind: "invalid_credentials" };
  if (code === "email_not_confirmed") return { kind: "email_not_confirmed" };
  if (code === "otp_expired" || code === "otp_disabled") return { kind: "wrong_code" };
  if (code === "weak_password") return { kind: "weak_password" };
  if (status === 401 || code === "bad_jwt" || code === "session_not_found" || code === "session_expired" || code === "refresh_token_not_found" || code === "refresh_token_already_used")
    return { kind: "unauthorised" };
  if (code === "user_already_exists" || code === "email_exists") return { kind: "failed", code: "user_exists" };
  return { kind: "failed", code: code ? `auth_${code}` : `auth_http_${status}` };
}

async function readBody(res: Response): Promise<unknown> {
  const type = res.headers.get("Content-Type") || "";
  if (!type.includes("json")) return null;
  return res.json();
}

function isSession(v: unknown): v is Session {
  const s = v as Session | null;
  return !!s && typeof s.access_token === "string" && typeof s.refresh_token === "string";
}

export function realBackend(cfg: RealConfig): Backend {
  const fetchFn = cfg.fetch; // plain call, see makeServerRpc
  async function auth(
    path: string,
    init: { method?: string; body?: unknown; token?: string; userAgent?: string },
  ): Promise<{ status: number; body: unknown } | { status: 0; body: null; code: string }> {
    const headers: Record<string, string> = { apikey: cfg.anonKey, "Content-Type": "application/json" };
    if (init.token) headers.Authorization = `Bearer ${init.token}`;
    // The device list shows the browser that signed in, so the person's own browser description is passed on.
    if (init.userAgent) headers["User-Agent"] = init.userAgent.slice(0, 512);
    try {
      const res = await fetchFn(`${cfg.url}/auth/v1${path}`, {
        method: init.method ?? "POST",
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: signal(),
      });
      return { status: res.status, body: await readBody(res) };
    } catch (err) {
      return { status: 0, body: null, code: err instanceof Error && err.name === "TimeoutError" ? "auth_timeout" : "auth_unreachable" };
    }
  }

  function outcome<T>(r: Awaited<ReturnType<typeof auth>>, pick: (b: unknown) => T | undefined): AuthOutcome<T> {
    if (r.status === 0) return { kind: "failed", code: (r as { code: string }).code };
    if (r.status >= 200 && r.status < 300) {
      const v = pick(r.body);
      return v === undefined ? { kind: "failed", code: "auth_bad_answer" } : { kind: "ok", value: v };
    }
    return mapError(r.status, r.body as GoTrueError | null);
  }

  const none = () => null;
  const session = (b: unknown) => (isSession(b) ? { access_token: b.access_token, refresh_token: b.refresh_token, expires_in: Number(b.expires_in) || 3600 } : undefined);

  async function rest(
    path: string,
    token: string,
    init: { method: string; body?: unknown },
  ): Promise<{ status: number; body: unknown } | { status: 0; body: null; code: string }> {
    try {
      const res = await fetchFn(`${cfg.url}/rest/v1${path}`, {
        method: init.method,
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept-Profile": "identity",
          "Content-Profile": "identity",
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: signal(),
      });
      return { status: res.status, body: await readBody(res) };
    } catch (err) {
      return { status: 0, body: null, code: err instanceof Error && err.name === "TimeoutError" ? "rest_timeout" : "rest_unreachable" };
    }
  }

  function restFail(r: { status: number; body: unknown }): AuthOutcome<never> {
    if (r.status === 0) return { kind: "failed", code: (r as unknown as { code: string }).code };
    if (r.status === 401) return { kind: "unauthorised" };
    return { kind: "failed", code: `rest_http_${r.status}` };
  }

  return {
    demo: false,

    async signUp(email, password, name, userAgent) {
      const r = await auth("/signup", {
        body: { email, password, data: { name, password_changed_at: new Date().toISOString() } },
        userAgent,
      });
      return outcome(r, none);
    },

    async verifyEmailCode(email, code, userAgent) {
      return outcome(await auth("/verify", { body: { type: "email", email, token: code }, userAgent }), session);
    },

    async passwordGrant(email, password, userAgent) {
      return outcome(await auth("/token?grant_type=password", { body: { email, password }, userAgent }), session);
    },

    async sendSignInCode(email) {
      return outcome(await auth("/otp", { body: { email, create_user: false } }), none);
    },

    async resendSignUpCode(email) {
      return outcome(await auth("/resend", { body: { type: "signup", email } }), none);
    },

    async sendReset(email) {
      return outcome(await auth("/recover", { body: { email } }), none);
    },

    async verifyResetCode(email, code, userAgent) {
      return outcome(await auth("/verify", { body: { type: "recovery", email, token: code }, userAgent }), session);
    },

    async setPassword(token, password, changedAt) {
      return outcome(
        await auth("/user", { method: "PUT", token, body: { password, data: { password_changed_at: changedAt } } }),
        none,
      );
    },

    async getUser(token) {
      const r = await auth("/user", { method: "GET", token });
      return outcome<AccountUser>(r, (b) => {
        const u = b as { email?: unknown; user_metadata?: Record<string, unknown> } | null;
        if (!u || typeof u.email !== "string") return undefined;
        const meta = u.user_metadata ?? {};
        return {
          email: u.email,
          name: typeof meta.name === "string" && meta.name.trim() ? meta.name.trim() : null,
          password_changed_at: typeof meta.password_changed_at === "string" ? meta.password_changed_at : null,
        };
      });
    },

    async refresh(refreshToken) {
      return outcome(await auth("/token?grant_type=refresh_token", { body: { refresh_token: refreshToken } }), session);
    },

    async logout(token) {
      return outcome(await auth("/logout?scope=local", { token }), none);
    },

    async listSessions(token) {
      const r = await rest("/rpc/list_my_sessions", token, { method: "POST", body: {} });
      if (r.status !== 200 || !Array.isArray(r.body)) return r.status === 200 ? { kind: "failed", code: "rest_bad_answer" } : restFail(r);
      const rows: DeviceRow[] = [];
      for (const row of r.body as Record<string, unknown>[]) {
        if (typeof row.session_id !== "string") continue;
        rows.push({
          session_id: row.session_id,
          last_refreshed_at: typeof row.last_refreshed_at === "string" ? row.last_refreshed_at : null,
          user_agent: typeof row.user_agent === "string" ? row.user_agent : null,
          is_current: row.is_current === true,
        });
      }
      return { kind: "ok", value: rows };
    },

    async revokeSession(token, sessionId) {
      const r = await rest("/rpc/revoke_my_session", token, { method: "POST", body: { p_session_id: sessionId } });
      if (r.status !== 200 || typeof r.body !== "boolean") return r.status === 200 ? { kind: "failed", code: "rest_bad_answer" } : restFail(r);
      return { kind: "ok", value: r.body };
    },

    async requestDeletion(token): Promise<DeletionAnswer> {
      const r = await rest("/rpc/request_deletion", token, {
        method: "POST",
        body: { p_scope: "account", p_confirm_close_blocking: false },
      });
      if (r.status === 401) return { kind: "signed_out" };
      if (r.status !== 200) return { kind: "failed", code: r.status === 0 ? (r as { code: string }).code : `rest_http_${r.status}` };
      const v = r.body as { status?: string; reason?: string } | null;
      switch (v?.status) {
        case "opened":
        case "already_open":
          // "waiting" (a payment page still open, P10) is not known to identity.request_deletion in slice 1.
          return { kind: "requested" };
        case "blocked":
          return { kind: "holds_notice" };
        case "refused":
          if (v.reason === "no_live_session") return { kind: "signed_out" };
          return { kind: "failed", code: `deletion_refused_${v.reason ?? "unknown"}` };
        default:
          return { kind: "failed", code: "deletion_bad_answer" };
      }
    },

    async cancelDeletion(token): Promise<CancelAnswer> {
      // The person's own open request. deletion_requests is readable by its owner (row rule deletion_requests_own).
      const q = await rest("/deletion_requests?select=id,state&scope=eq.account&state=eq.pending&limit=1", token, {
        method: "GET",
      });
      if (q.status === 401) return { kind: "signed_out" };
      if (q.status !== 200 || !Array.isArray(q.body)) return { kind: "failed", code: q.status === 0 ? (q as { code: string }).code : `rest_http_${q.status}` };
      const row = (q.body as { id?: unknown }[])[0];
      if (!row || typeof row.id !== "string") return { kind: "not_found" };
      const r = await rest("/rpc/cancel_deletion", token, { method: "POST", body: { p_request_id: row.id } });
      if (r.status === 401) return { kind: "signed_out" };
      if (r.status !== 200) return { kind: "failed", code: r.status === 0 ? (r as { code: string }).code : `rest_http_${r.status}` };
      const v = r.body as { status?: string; reason?: string } | null;
      if (v?.status === "cancelled") return { kind: "cancelled" };
      if (v?.reason === "no_live_session") return { kind: "signed_out" };
      if (v?.reason === "not_found") return { kind: "not_found" };
      if (v?.reason === "not_pending") return { kind: "too_late" };
      return { kind: "failed", code: `cancel_refused_${v?.reason ?? "unknown"}` };
    },

    extras() {
      // The notice lives in Jenazah's database and the Jumpstart link in the Hub: a later slice.
      return { notices: [], jumpstart: { connected: false } };
    },
  };
}
