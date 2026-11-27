// Failure reporting (Mizan). Every failure goes to account_server.report_failure, and to the console as a short
// line. Neither ever carries an email, a password, a code, a token, or a network address: only short code words.

import type { Reporter } from "./types.ts";

export const SERVICE = "account_server";

/** The same rule as identity._code: anything that could be personal is thrown away, not trimmed. */
export function safeCode(value: string): string | null {
  if (!value) return null;
  if (value.includes("@")) return null;
  if (/%40|:\/\/|nok-/i.test(value)) return null;
  if (value.length > 64) return null;
  if (/^[0-9]{6,}$/.test(value)) return null;
  if (/[0-9]{6,}/.test(value)) return null;
  // Anything that looks like an IPv4 or IPv6 address.
  if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(value)) return null;
  if (/[0-9a-f]{1,4}:[0-9a-f]{0,4}:/i.test(value)) return null;
  return value.replace(/[^a-zA-Z0-9_.:-]/g, "_");
}

export function safePayload(payload: Record<string, string | number | boolean>): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  let dropped = 0;
  for (const [k, v] of Object.entries(payload)) {
    const key = safeCode(k);
    if (key !== k) {
      dropped++;
      continue;
    }
    if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "number") {
      if (Number.isFinite(v) && !/[0-9]{6,}/.test(String(v))) out[k] = v;
      else dropped++;
    } else {
      const s = safeCode(v);
      if (s === v) out[k] = v;
      else dropped++;
    }
  }
  if (dropped) out.dropped = dropped;
  return out;
}

/** One console line, the same safe content as the report. */
export function logLine(level: "error" | "warn", errorType: string, payload: Record<string, string | number | boolean>) {
  const line = JSON.stringify({ service: SERVICE, error_type: safeCode(errorType) ?? "redacted", ...safePayload(payload) });
  if (level === "error") console.error(line);
  else console.warn(line);
}

/** Demo: the console only, no outside call. */
export function consoleReporter(): Reporter {
  return {
    async report(errorType, payload = {}) {
      logLine("warn", errorType, { demo: true, ...payload });
    },
  };
}

/**
 * Real: report_failure through the account-server key, and the console. If the report itself fails, that
 * failure goes to the console (it cannot go to the database that just refused it).
 */
export function rpcReporter(call: (fn: string, args: Record<string, unknown>) => Promise<Response>): Reporter {
  return {
    async report(errorType, payload = {}) {
      const clean = safePayload(payload);
      const type = safeCode(errorType) ?? "redacted";
      logLine("error", type, clean);
      try {
        // The database names the row 'account_server' itself (S2K-02): no service name is sent.
        const res = await call("report_failure", {
          p_error_type: type,
          p_message: type,
          p_payload: clean,
        });
        if (!res.ok) logLine("error", "report_failure_refused", { status: res.status });
      } catch (err) {
        logLine("error", "report_failure_unreachable", { reason: err instanceof Error ? safeCode(err.name) ?? "error" : "error" });
      }
    },
  };
}
