// Shared types for the MusTech account server piece (slice 1).
// Contract: MusTech-Core/docs/account-stage3/BUILD_SLICE_1.md

export interface Env {
  /** "1" answers every route from fixed sample data and calls nothing outside. */
  ACCOUNT_DEMO?: string;
  /** https://<project>.supabase.co, no trailing slash. */
  SUPABASE_URL?: string;
  /** The project's anon (publishable) key. Never the service-role key. */
  SUPABASE_ANON_KEY?: string;
  /** Secret for the HMAC of an email or a network before it reaches the attempt limits. */
  ACCOUNT_KEY_PEPPER?: string;
  /** K9: this server's own key (mtas_ and 64 hex), made by identity.issue_account_server_key(). See serverRpc(). */
  ACCOUNT_SERVER_KEY?: string;
  /** The Send Email hook's signing secret, as the sign-in service shows it: "v1,whsec_...". */
  ACCOUNT_EMAIL_HOOK_SECRET?: string;
  /** Cloudflare Email Service: the account id and a token that may send email, nothing else. */
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_EMAIL_TOKEN?: string;
  /** The sender's address. Must be on send.mustechgroup.com. Default account@send.mustechgroup.com. */
  ACCOUNT_EMAIL_FROM?: string;
}

/** Attempt kinds, exactly as identity.attempt_limits allows them. */
export type AttemptKind = "sign_in_net" | "sign_in_fail" | "code" | "reset" | "sign_up";

export interface AttemptAnswer {
  allowed: boolean;
  wait_seconds: number;
}

/** The three attempt functions. Real: account_server.* through serverRpc(). Demo: in memory. */
export interface Limiter {
  note(kind: AttemptKind, keyHash: string): Promise<AttemptAnswer>;
  reached(kind: AttemptKind, keyHash: string): Promise<boolean>;
  clear(kind: AttemptKind, keyHash: string): Promise<void>;
}

/** Reports a failure to Mizan (account_server.report_failure, which writes identity.mizan_audit_logs). Codes only: never an email, password, or address. */
export interface Reporter {
  report(errorType: string, payload?: Record<string, string | number | boolean>): Promise<void>;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface AccountUser {
  email: string;
  name: string | null;
  password_changed_at: string | null;
}

export interface DeviceRow {
  session_id: string;
  last_refreshed_at: string | null;
  user_agent: string | null;
  is_current: boolean;
}

/** Outcome words from the sign-in service, already mapped from its error codes. */
export type AuthOutcome<T> =
  | { kind: "ok"; value: T }
  | { kind: "invalid_credentials" }
  | { kind: "email_not_confirmed" }
  | { kind: "wrong_code" }
  | { kind: "weak_password" }
  | { kind: "rate_limited" }
  | { kind: "unauthorised" }
  | { kind: "failed"; code: string };

export type DeletionAnswer =
  | { kind: "requested" }
  | { kind: "waiting"; closes_at: string }
  | { kind: "holds_notice" }
  | { kind: "signed_out" }
  | { kind: "failed"; code: string };

export type CancelAnswer =
  | { kind: "cancelled" }
  | { kind: "not_found" }
  | { kind: "too_late" }
  | { kind: "signed_out" }
  | { kind: "failed"; code: string };

/** Everything that talks to the sign-in service or the identity schema. Real or demo. */
export interface Backend {
  readonly demo: boolean;
  signUp(email: string, password: string, name: string, userAgent: string): Promise<AuthOutcome<null>>;
  /** Email code: confirms a sign-up, or finishes a second step. GoTrue verify type "email". */
  verifyEmailCode(email: string, code: string, userAgent: string): Promise<AuthOutcome<Session>>;
  passwordGrant(email: string, password: string, userAgent: string): Promise<AuthOutcome<Session>>;
  /** Sends a sign-in code to an existing account only (create_user false). */
  sendSignInCode(email: string): Promise<AuthOutcome<null>>;
  resendSignUpCode(email: string): Promise<AuthOutcome<null>>;
  sendReset(email: string): Promise<AuthOutcome<null>>;
  verifyResetCode(email: string, code: string, userAgent: string): Promise<AuthOutcome<Session>>;
  setPassword(accessToken: string, password: string, changedAt: string): Promise<AuthOutcome<null>>;
  getUser(accessToken: string): Promise<AuthOutcome<AccountUser>>;
  refresh(refreshToken: string): Promise<AuthOutcome<Session>>;
  logout(accessToken: string): Promise<AuthOutcome<null>>;
  listSessions(accessToken: string): Promise<AuthOutcome<DeviceRow[]>>;
  revokeSession(accessToken: string, sessionId: string): Promise<AuthOutcome<boolean>>;
  requestDeletion(accessToken: string, demoCase: string | null): Promise<DeletionAnswer>;
  cancelDeletion(accessToken: string): Promise<CancelAnswer>;
  /** Demo only: the notice and Jumpstart rows. Real mode answers [] and false (later slice). */
  extras(accessToken: string): { notices: { ends_on: string }[]; jumpstart: { connected: boolean } };
}

export interface LeakCheck {
  /** true: found in the leaked list. false: not found. null: the check could not run. */
  isLeaked(password: string): Promise<boolean | null>;
}

export interface Deps {
  backend: Backend;
  limiter: Limiter;
  reporter: Reporter;
  leaks: LeakCheck;
  pepper: string;
  now: () => Date;
}
