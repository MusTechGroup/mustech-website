// Builds the parts for one request from the environment. Demo mode builds nothing that can reach outside.

import { demoBackend, demoLeakCheck, memoryLimiter } from "./demo.ts";
import { fail } from "./http.ts";
import { hibpLeakCheck } from "./pwned.ts";
import { consoleReporter, logLine } from "./report.ts";
import { makeServerRpc, realBackend, realLimiter, realReporter } from "./supabase.ts";
import type { Deps, Env } from "./types.ts";

const DEMO_PEPPER = "demo-pepper-not-a-secret-used-only-in-demo-mode";

let demoWorld: Deps | null = null;

/** Demo: one world per isolate, so the sample data and the counts last for the local session. */
export function demoDeps(now: () => Date = () => new Date()): Deps {
  return {
    backend: demoBackend(now),
    limiter: memoryLimiter(now),
    reporter: consoleReporter(),
    leaks: demoLeakCheck(),
    pepper: DEMO_PEPPER,
    now,
  };
}

export function isDemo(env: Env): boolean {
  return env.ACCOUNT_DEMO === "1";
}

/** Returns the parts, or a ready `unavailable` Response when the configuration is incomplete. */
export function depsFor(env: Env, fetchFn: typeof fetch = fetch): Deps | Response {
  if (isDemo(env)) {
    demoWorld ??= demoDeps();
    return demoWorld;
  }
  const missing: string[] = [];
  const url = env.SUPABASE_URL?.replace(/\/+$/, "");
  if (!url || !/^https:\/\//.test(url)) missing.push("SUPABASE_URL");
  if (!env.SUPABASE_ANON_KEY) missing.push("SUPABASE_ANON_KEY");
  if (!env.ACCOUNT_KEY_PEPPER || env.ACCOUNT_KEY_PEPPER.length < 32) missing.push("ACCOUNT_KEY_PEPPER");
  if (!env.ACCOUNT_SERVER_KEY || !/^mtas_[0-9a-f]{64}$/.test(env.ACCOUNT_SERVER_KEY)) missing.push("ACCOUNT_SERVER_KEY");
  if (missing.length) {
    // Cannot reach report_failure without the configuration, so the console carries it: names only, no values.
    logLine("error", "config_missing", Object.fromEntries(missing.map((m) => [`missing_${m}`, true])));
    return fail("unavailable").toResponse();
  }
  const cfg = { url: url!, anonKey: env.SUPABASE_ANON_KEY!, serverKey: env.ACCOUNT_SERVER_KEY!, fetch: fetchFn };
  const serverRpc = makeServerRpc(cfg);
  const reporter = realReporter(serverRpc);
  return {
    backend: realBackend(cfg),
    limiter: realLimiter(serverRpc),
    reporter,
    leaks: hibpLeakCheck(fetchFn, reporter),
    pepper: env.ACCOUNT_KEY_PEPPER!,
    now: () => new Date(),
  };
}

/** For tests: forget the demo world. */
export function resetDemoWorld() {
  demoWorld = null;
}
