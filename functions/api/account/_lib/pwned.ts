// Leaked-password check: Have I Been Pwned "range" API, k-anonymity. Only the first 5 hex characters of the
// SHA-1 leave this server; the password and its full hash never do. Padding is asked for, so the answer's size
// says nothing either. https://haveibeenpwned.com/API/v3#PwnedPasswords

import { sha1HexUpper } from "./crypto.ts";
import type { LeakCheck, Reporter } from "./types.ts";

export function hibpLeakCheck(fetchFn: typeof fetch, reporter: Reporter): LeakCheck {
  return {
    async isLeaked(password) {
      const hash = await sha1HexUpper(password);
      const prefix = hash.slice(0, 5);
      const suffix = hash.slice(5);
      let text: string;
      try {
        const res = await fetchFn(`https://api.pwnedpasswords.com/range/${prefix}`, {
          headers: { "Add-Padding": "true", "User-Agent": "mustech-account-server" },
          signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) {
          await reporter.report("hibp_refused", { status: res.status });
          return null;
        }
        text = await res.text();
      } catch (err) {
        await reporter.report("hibp_unreachable", { reason: err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network" });
        return null;
      }
      for (const line of text.split("\n")) {
        const [s, count] = line.trim().split(":");
        // Padding rows carry a count of 0 and are not real leaks.
        if (s === suffix && Number(count) > 0) return true;
      }
      return false;
    },
  };
}
