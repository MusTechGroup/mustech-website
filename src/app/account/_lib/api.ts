"use client";

// The browser side of the MusTech account. Every call goes to the server piece at /api/account/*
// (Cloudflare Pages Functions); the browser never talks to the sign-in service directly.
// The session lives in HttpOnly cookies set by the server piece, never in browser storage.

export type ApiError = {
  ok: false;
  error: string;
  message: string;
  retry_after_seconds?: number;
};

export type ApiResult<T> = ({ ok: true } & T) | ApiError;

export type Me = {
  name: string;
  email: string;
  initial: string;
  password_changed_at: string | null;
  notices: { ends_on: string | null }[];
  jumpstart: { connected: boolean };
};

export type Device = {
  id: string;
  kind: "phone" | "tablet" | "computer";
  label: string;
  last_used_at: string | null;
  this_device: boolean;
};

const NETWORK_ERROR: ApiError = {
  ok: false,
  error: "network",
  message: "We could not reach the account service. Check your connection, then try again.",
};

const UNREADABLE_ERROR: ApiError = {
  ok: false,
  error: "bad_response",
  message: "The account service sent an answer we could not read. Try again in a moment.",
};

/* Demo mode: the server piece marks every answer with X-Account-Demo: 1. */
let demo = false;
const demoListeners = new Set<() => void>();

function markDemo() {
  if (demo) return;
  demo = true;
  demoListeners.forEach((fn) => fn());
}

export function subscribeDemo(fn: () => void) {
  demoListeners.add(fn);
  return () => {
    demoListeners.delete(fn);
  };
}

export function isDemo() {
  return demo;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export async function api<T = Record<string, never>>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<ApiResult<T>> {
  const method = options.method ?? (options.body === undefined ? "GET" : "POST");
  let res: Response;
  try {
    res = await fetch(`/api/account${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "mustech-account",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    return NETWORK_ERROR;
  }

  if (res.headers.get("X-Account-Demo") === "1") markDemo();

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    return res.status === 401 ? signedOut() : UNREADABLE_ERROR;
  }

  if (isRecord(data) && data.ok === true) return data as { ok: true } & T;
  if (isRecord(data) && data.ok === false && typeof data.error === "string") {
    return {
      ok: false,
      error: data.error,
      message: typeof data.message === "string" && data.message ? data.message : UNREADABLE_ERROR.message,
      retry_after_seconds: typeof data.retry_after_seconds === "number" ? data.retry_after_seconds : undefined,
    };
  }
  return res.status === 401 ? signedOut() : UNREADABLE_ERROR;
}

function signedOut(): ApiError {
  return { ok: false, error: "signed_out", message: "You are signed out. Sign in to carry on." };
}

/** The message for an error, with a plain wait time added when the server asks us to wait. */
export function errorText(err: ApiError): string {
  if (err.error === "rate_limited" && err.retry_after_seconds && !/minute|second/i.test(err.message)) {
    const mins = Math.max(1, Math.ceil(err.retry_after_seconds / 60));
    return `${err.message} You can try again in about ${mins} ${mins === 1 ? "minute" : "minutes"}.`;
  }
  return err.message;
}

/* "Last used" is a cookie on this device only (mt_last), never the account. */
export type LastUsed = "password" | "code" | null;

export function readLastUsed(): LastUsed {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)mt_last=(password|code)(?:;|$)/);
  return m ? (m[1] as "password" | "code") : null;
}

/* The email waiting for a code, carried from one page to the next in this tab only.
   Never a password, never a token. */
export type Pending = { email: string; purpose: "sign_up" | "sign_in" };
const PENDING_KEY = "mt_account_pending";

export function savePending(p: Pending): boolean {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

/** The stored text itself, so React can compare snapshots. */
export function readPendingRaw(): string | null {
  try {
    return window.sessionStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
}

export function readPending(): Pending | null {
  return parsePending(readPendingRaw());
}

export function parsePending(raw: string | null | undefined): Pending | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (
      isRecord(v) &&
      typeof v.email === "string" &&
      (v.purpose === "sign_up" || v.purpose === "sign_in")
    ) {
      return { email: v.email, purpose: v.purpose };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPending(): void {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Storage blocked: there is nothing to clear, and nothing was kept.
    return;
  }
}

/* Dates shown to people are Singapore time. */
const SG = "Asia/Singapore";

function toDate(value: string): Date | null {
  // A plain date (2027-03-13) is a calendar day, so read it at Singapore noon to keep the day.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+08:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDay(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = toDate(value);
  if (!d) return null;
  return new Intl.DateTimeFormat("en-GB", { timeZone: SG, day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** "14:32 today" or "14:32 on 27 November", in Singapore time. */
export function formatTimeOrDay(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = toDate(value);
  if (!d) return null;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: SG, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: SG, day: "numeric", month: "long" });
  return day.format(d) === day.format(new Date()) ? `${time} today` : `${time} on ${day.format(d)}`;
}

export function looksLikeEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

export const MIN_PASSWORD = 10;
