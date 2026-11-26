// Demo mode (ACCOUNT_DEMO=1): fixed sample data held in memory for the session, and no outside call at all.
// The code 123456 and the password demo-password-1 are right; everything else is wrong. Limits still count.

import type {
  AttemptKind,
  AuthOutcome,
  Backend,
  CancelAnswer,
  DeletionAnswer,
  DeviceRow,
  LeakCheck,
  Limiter,
  Session,
} from "./types.ts";

export const DEMO_CODE = "123456";
export const DEMO_PASSWORD = "demo-password-1";

/** The same numbers as identity._attempt_rule (P12, 26 November 2026). Keep the two in step. */
export const ATTEMPT_RULES: Record<AttemptKind, { max: number; windowSeconds: number }> = {
  sign_in_net: { max: 10, windowSeconds: 15 * 60 },
  sign_in_fail: { max: 20, windowSeconds: 15 * 60 },
  code: { max: 5, windowSeconds: 15 * 60 },
  reset: { max: 3, windowSeconds: 60 * 60 },
  sign_up: { max: 3, windowSeconds: 60 * 60 },
};

/** In-memory copy of note_attempt / attempt_limit_reached / clear_attempts, fixed windows and all. */
export function memoryLimiter(now: () => Date): Limiter {
  const rows = new Map<string, { start: number; attempts: number }>();
  return {
    async note(kind, key) {
      const rule = ATTEMPT_RULES[kind];
      const t = now().getTime();
      const id = `${kind}|${key}`;
      const row = rows.get(id);
      if (!row || row.start + rule.windowSeconds * 1000 <= t) rows.set(id, { start: t, attempts: 1 });
      else row.attempts++;
      const r = rows.get(id)!;
      if (r.attempts <= rule.max) return { allowed: true, wait_seconds: 0 };
      return { allowed: false, wait_seconds: Math.max(1, Math.ceil((r.start + rule.windowSeconds * 1000 - t) / 1000)) };
    },
    async reached(kind, key) {
      const rule = ATTEMPT_RULES[kind];
      const r = rows.get(`${kind}|${key}`);
      return !!r && r.attempts >= rule.max && r.start + rule.windowSeconds * 1000 > now().getTime();
    },
    async clear(kind, key) {
      rows.delete(`${kind}|${key}`);
    },
  };
}

/** A few passwords every leak list holds, so the weak-password answer can be seen in demo. */
export function demoLeakCheck(): LeakCheck {
  const leaked = new Set(["password123", "1234567890", "qwertyuiop", "password1234", "iloveyou123"]);
  return { isLeaked: async (p) => leaked.has(p.toLowerCase()) };
}

const UA = {
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  ipad: "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
};

interface DemoSession {
  devices: DeviceRow[];
  deletion: null | { state: "requested" } | { state: "waiting"; closes_at: string };
  password_changed_at: string;
}

const AT = "demo-at.";
const RT = "demo-rt.";

export function demoBackend(now: () => Date): Backend {
  const sessions = new Map<string, DemoSession>();

  function open(): Session {
    const sid = crypto.randomUUID();
    sessions.set(sid, {
      devices: [
        { session_id: crypto.randomUUID(), last_refreshed_at: now().toISOString(), user_agent: UA.android, is_current: true },
        { session_id: crypto.randomUUID(), last_refreshed_at: "2026-11-24T11:20:00.000Z", user_agent: UA.mac, is_current: false },
        { session_id: crypto.randomUUID(), last_refreshed_at: "2026-10-03T06:45:00.000Z", user_agent: UA.ipad, is_current: false },
      ],
      deletion: null,
      password_changed_at: "2026-11-26T01:00:00.000Z",
    });
    return { access_token: AT + sid, refresh_token: RT + sid, expires_in: 3600 };
  }

  function find(token: string, prefix: string): DemoSession | null {
    if (!token.startsWith(prefix)) return null;
    return sessions.get(token.slice(prefix.length)) ?? null;
  }

  const okNull: AuthOutcome<null> = { kind: "ok", value: null };
  const signedOut = { kind: "unauthorised" } as const;

  return {
    demo: true,
    async signUp() {
      return okNull;
    },
    async verifyEmailCode(_e, code) {
      return code === DEMO_CODE ? { kind: "ok", value: open() } : { kind: "wrong_code" };
    },
    async passwordGrant(_e, password) {
      return password === DEMO_PASSWORD ? { kind: "ok", value: open() } : { kind: "invalid_credentials" };
    },
    async sendSignInCode() {
      return okNull;
    },
    async resendSignUpCode() {
      return okNull;
    },
    async sendReset() {
      return okNull;
    },
    async verifyResetCode(_e, code) {
      return code === DEMO_CODE ? { kind: "ok", value: open() } : { kind: "wrong_code" };
    },
    async setPassword(token, _p, changedAt) {
      const s = find(token, AT);
      if (!s) return signedOut;
      s.password_changed_at = changedAt;
      return okNull;
    },
    async getUser(token) {
      const s = find(token, AT);
      if (!s) return signedOut;
      return { kind: "ok", value: { name: "Nurul Huda", email: "nurul.huda@gmail.com", password_changed_at: s.password_changed_at } };
    },
    async refresh(token) {
      const s = find(token, RT);
      if (!s) return signedOut;
      return { kind: "ok", value: { access_token: AT + token.slice(RT.length), refresh_token: token, expires_in: 3600 } };
    },
    async logout(token) {
      if (!token.startsWith(AT)) return signedOut;
      sessions.delete(token.slice(AT.length));
      return okNull;
    },
    async listSessions(token) {
      const s = find(token, AT);
      if (!s) return signedOut;
      return { kind: "ok", value: s.devices.map((d) => (d.is_current ? { ...d, last_refreshed_at: now().toISOString() } : d)) };
    },
    async revokeSession(token, id) {
      const s = find(token, AT);
      if (!s) return signedOut;
      const i = s.devices.findIndex((d) => d.session_id === id);
      if (i < 0) return { kind: "ok", value: false };
      const wasCurrent = s.devices[i].is_current;
      s.devices.splice(i, 1);
      if (wasCurrent) sessions.delete(token.slice(AT.length));
      return { kind: "ok", value: true };
    },
    async requestDeletion(token, demoCase): Promise<DeletionAnswer> {
      const s = find(token, AT);
      if (!s) return { kind: "signed_out" };
      if (s.deletion) return s.deletion.state === "waiting" ? { kind: "waiting", closes_at: s.deletion.closes_at } : { kind: "requested" };
      // The sample person looks after a notice, so by default deletion is stopped. demo_case lets the founder
      // see the other two screens: "requested" (can delete) and "waiting" (a payment page still open).
      const pick = demoCase === "requested" || demoCase === "waiting" ? demoCase : "holds_notice";
      if (pick === "holds_notice") return { kind: "holds_notice" };
      if (pick === "waiting") {
        const closes_at = new Date(now().getTime() + 45 * 60 * 1000).toISOString();
        s.deletion = { state: "waiting", closes_at };
        return { kind: "waiting", closes_at };
      }
      s.deletion = { state: "requested" };
      return { kind: "requested" };
    },
    async cancelDeletion(token): Promise<CancelAnswer> {
      const s = find(token, AT);
      if (!s) return { kind: "signed_out" };
      if (!s.deletion) return { kind: "not_found" };
      s.deletion = null;
      return { kind: "cancelled" };
    },
    extras() {
      return { notices: [{ ends_on: "2027-03-13" }], jumpstart: { connected: false } };
    },
  };
}
