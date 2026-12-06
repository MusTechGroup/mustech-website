// Server piece tests: node --test (Node 24 strips the types). Run with `npm run test:account`.

import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import { onRequest } from "../../functions/api/account/[[route]].ts";
import { demoDeps, depsFor, resetDemoWorld } from "../../functions/api/account/_lib/deps.ts";
import { DEMO_CODE, DEMO_PASSWORD } from "../../functions/api/account/_lib/demo.ts";
import { handle } from "../../functions/api/account/_lib/routes.ts";
import { networkOf } from "../../functions/api/account/_lib/network.ts";
import { safeCode, safePayload } from "../../functions/api/account/_lib/report.ts";
import { makeServerRpc } from "../../functions/api/account/_lib/supabase.ts";
import type { Deps } from "../../functions/api/account/_lib/types.ts";

const ORIGIN = "https://mustechgroup.com";
const IP = "203.0.113.45";

function req(path: string, opts: { method?: string; body?: unknown; csrf?: boolean; origin?: string | null; cookie?: string; ip?: string } = {}) {
  const headers = new Headers();
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  if (method === "POST") {
    if (opts.csrf !== false) headers.set("X-Requested-With", "mustech-account");
    if (opts.origin !== null) headers.set("Origin", opts.origin ?? ORIGIN);
    headers.set("Content-Type", "application/json");
  }
  headers.set("CF-Connecting-IP", opts.ip ?? IP);
  headers.set("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36");
  if (opts.cookie) headers.set("Cookie", opts.cookie);
  return new Request(`${ORIGIN}/api/account/${path}`, {
    method,
    headers,
    body: opts.body === undefined ? (method === "POST" ? "" : undefined) : JSON.stringify(opts.body),
  });
}

function cookiesOf(res: Response): string[] {
  return res.headers.getSetCookie();
}

/** Turns Set-Cookie lines into a Cookie header, as a browser would (Max-Age=0 removes). */
function jar(res: Response, prev = ""): string {
  const map = new Map<string, string>();
  for (const p of prev.split(";").map((s) => s.trim()).filter(Boolean)) {
    const i = p.indexOf("=");
    map.set(p.slice(0, i), p.slice(i + 1));
  }
  for (const c of cookiesOf(res)) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    const k = pair.slice(0, i);
    if (/Max-Age=0\b/.test(c)) map.delete(k);
    else map.set(k, pair.slice(i + 1));
  }
  return [...map].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function json(res: Response) {
  return (await res.json()) as Record<string, any>;
}

let deps: Deps;
let clock: number;
beforeEach(() => {
  clock = Date.parse("2026-11-26T04:00:00Z");
  deps = demoDeps(() => new Date(clock));
});

async function signedIn(): Promise<string> {
  const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: DEMO_PASSWORD } }), deps);
  assert.equal(res.status, 200);
  return jar(res);
}

// ---------------------------------------------------------------------------------------------------------

describe("CSRF guard", () => {
  it("refuses a POST without the header", async () => {
    const res = await handle(req("sign-in", { body: { email: "a@b.co", password: "x" }, csrf: false }), deps);
    assert.equal(res.status, 403);
    assert.equal((await json(res)).error, "forbidden");
  });
  it("refuses a POST from another origin", async () => {
    const res = await handle(req("sign-in", { body: { email: "a@b.co", password: "x" }, origin: "https://evil.example" }), deps);
    assert.equal(res.status, 403);
  });
  it("refuses a POST with no Origin and no Sec-Fetch-Site", async () => {
    const res = await handle(req("sign-out", { method: "POST", origin: null }), deps);
    assert.equal(res.status, 403);
  });
  it("lets a GET through without the header, and every answer is no-store", async () => {
    const res = await handle(req("me"), deps);
    assert.equal(res.status, 401);
    assert.equal((await json(res)).error, "signed_out");
    assert.equal(res.headers.get("Cache-Control"), "no-store");
  });
});

describe("cookies", () => {
  it("sets mt_at on /, mt_rt on /api/account, both HttpOnly Secure SameSite=Lax; mt_last for a year", async () => {
    const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: DEMO_PASSWORD } }), deps);
    assert.deepEqual(await json(res), { ok: true, method: "password" });
    const c = cookiesOf(res);
    const at = c.find((x) => x.startsWith("mt_at="))!;
    const rt = c.find((x) => x.startsWith("mt_rt="))!;
    const last = c.find((x) => x.startsWith("mt_last="))!;
    for (const x of [at, rt]) {
      assert.match(x, /; HttpOnly/);
      assert.match(x, /; Secure/);
      assert.match(x, /; SameSite=Lax/);
    }
    assert.match(at, /; Path=\/;/);
    assert.match(rt, /; Path=\/api\/account;/);
    assert.match(last, /^mt_last=password; Path=\/; Max-Age=31536000; Secure; SameSite=Lax$/);
  });
  it("sign-out clears both", async () => {
    const cookie = await signedIn();
    const res = await handle(req("sign-out", { method: "POST", cookie }), deps);
    assert.equal(res.status, 200);
    const c = cookiesOf(res);
    assert.ok(c.some((x) => x.startsWith("mt_at=;") && /Max-Age=0/.test(x)));
    assert.ok(c.some((x) => x.startsWith("mt_rt=;") && /Path=\/api\/account/.test(x) && /Max-Age=0/.test(x)));
    const after = await handle(req("me", { cookie: jar(res, cookie) }), deps);
    assert.equal(after.status, 401);
  });
});

describe("sign-up", () => {
  it("answers the same for a known and an unknown email (demo)", async () => {
    const a = await handle(req("sign-up", { body: { name: "Nurul", email: "nurul.huda@gmail.com", password: "a-long-new-pass" } }), deps);
    const b = await handle(req("sign-up", { body: { name: "Nurul", email: "nobody.here@example.org", password: "a-long-new-pass" } }), deps);
    assert.equal(a.status, b.status);
    assert.deepEqual(await json(a), await json(b));
    assert.deepEqual(cookiesOf(a), cookiesOf(b));
  });
  it("refuses a short or leaked password", async () => {
    for (const password of ["short", "password123"]) {
      const res = await handle(req("sign-up", { body: { name: "N", email: "x@example.org", password } }), deps);
      assert.equal((await json(res)).error, "weak_password");
    }
  });
  it("past 3 an hour still answers ok, and sends no email", async () => {
    let sent = 0;
    const orig = deps.backend.signUp;
    deps.backend.signUp = async (...args) => {
      sent++;
      return orig(...args);
    };
    for (let i = 0; i < 5; i++) {
      const res = await handle(req("sign-up", { body: { name: "N", email: "x@example.org", password: "a-long-new-pass" } }), deps);
      assert.deepEqual(await json(res), { ok: true, next: "confirm" });
    }
    assert.equal(sent, 3);
    clock += 61 * 60 * 1000;
    await handle(req("sign-up", { body: { name: "N", email: "x@example.org", password: "a-long-new-pass" } }), deps);
    assert.equal(sent, 4, "a new window after an hour");
  });
});

describe("limits", () => {
  it("sign_in_net: 10 tries per network per 15 minutes, the 11th is refused", async () => {
    for (let i = 0; i < 10; i++) {
      const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: "wrong" } }), deps);
      assert.equal((await json(res)).error, "wrong_password", `try ${i + 1}`);
    }
    const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: DEMO_PASSWORD } }), deps);
    const body = await json(res);
    assert.equal(res.status, 429);
    assert.equal(body.error, "rate_limited");
    assert.ok(body.retry_after_seconds > 0 && body.retry_after_seconds <= 900);
    assert.equal(res.headers.get("Retry-After"), String(body.retry_after_seconds));
    // Another network is not refused.
    const other = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: DEMO_PASSWORD }, ip: "198.51.100.7" }), deps);
    assert.equal(other.status, 200);
  });
  it("a right password clears sign_in_net", async () => {
    for (let i = 0; i < 9; i++) await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: "wrong" } }), deps);
    await signedIn();
    for (let i = 0; i < 10; i++) {
      const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: "wrong" } }), deps);
      assert.equal(res.status, 401, `try ${i + 1} after the clear`);
    }
  });
  it("IPv6 counts by /64", async () => {
    for (let i = 0; i < 10; i++) await handle(req("sign-in", { body: { email: "n@example.org", password: "wrong" }, ip: `2001:db8:1:2::${i + 1}` }), deps);
    const res = await handle(req("sign-in", { body: { email: "n@example.org", password: "wrong" }, ip: "2001:db8:1:2:ffff::9" }), deps);
    assert.equal(res.status, 429);
  });
  it("sign_in_fail: 20 refusals from several networks, then a right password asks for an email code", async () => {
    for (let i = 0; i < 20; i++) {
      await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: "wrong" }, ip: `198.51.100.${i + 1}` }), deps);
    }
    const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: DEMO_PASSWORD }, ip: "192.0.2.1" }), deps);
    assert.deepEqual(await json(res), { ok: true, next: "second_step" });
    assert.equal(cookiesOf(res).length, 0, "no session reaches the browser before the code");
    const fin = await handle(req("confirm", { body: { email: "nurul.huda@gmail.com", code: DEMO_CODE } }), deps);
    assert.equal(fin.status, 200);
  });
  it("code: 5 tries in 15 minutes, the 6th is refused even when right", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await handle(req("confirm", { body: { email: "n@example.org", code: "000000" } }), deps);
      assert.equal((await json(res)).error, "wrong_code");
    }
    const res = await handle(req("confirm", { body: { email: "n@example.org", code: DEMO_CODE } }), deps);
    assert.equal((await json(res)).error, "rate_limited");
    clock += 15 * 60 * 1000 + 1000;
    const later = await handle(req("confirm", { body: { email: "n@example.org", code: DEMO_CODE } }), deps);
    assert.equal(later.status, 200);
  });
  it("reset: 3 emails an hour, then still ok with no email", async () => {
    let sent = 0;
    deps.backend.sendReset = async () => {
      sent++;
      return { kind: "ok", value: null };
    };
    for (let i = 0; i < 4; i++) {
      const res = await handle(req("reset/request", { body: { email: "N@Example.org " } }), deps);
      assert.deepEqual(await json(res), { ok: true });
    }
    assert.equal(sent, 3);
  });
  it("reset/confirm counts under code and refuses a weak password before using a try", async () => {
    const weak = await handle(req("reset/confirm", { body: { email: "n@example.org", code: DEMO_CODE, password: "short" } }), deps);
    assert.equal((await json(weak)).error, "weak_password");
    for (let i = 0; i < 5; i++) await handle(req("reset/confirm", { body: { email: "n@example.org", code: "111111", password: "a-long-new-pass" } }), deps);
    const res = await handle(req("reset/confirm", { body: { email: "n@example.org", code: DEMO_CODE, password: "a-long-new-pass" } }), deps);
    assert.equal((await json(res)).error, "rate_limited");
  });
});

describe("account pages (demo)", () => {
  it("/me answers the sample person", async () => {
    const cookie = await signedIn();
    const body = await json(await handle(req("me", { cookie }), deps));
    assert.equal(body.name, "Nurul Huda");
    assert.equal(body.email, "nurul.huda@gmail.com");
    assert.equal(body.initial, "N");
    assert.deepEqual(body.notices, [{ ends_on: "2027-03-13" }]);
    assert.deepEqual(body.jumpstart, { connected: false });
  });
  it("/devices lists three, signs one out, then all others", async () => {
    const cookie = await signedIn();
    const list = (await json(await handle(req("devices", { cookie }), deps))).devices;
    assert.deepEqual(
      list.map((d: any) => [d.kind, d.label, d.this_device]),
      [
        ["phone", "Android phone, Chrome", true],
        ["computer", "Mac, Safari", false],
        ["tablet", "iPad, Safari", false],
      ],
    );
    const mac = list[1].id;
    assert.equal((await handle(req("devices/sign-out", { body: { id: mac }, cookie }), deps)).status, 200);
    const again = await handle(req("devices/sign-out", { body: { id: mac }, cookie }), deps);
    assert.equal((await json(again)).error, "not_found");
    assert.equal((await handle(req("devices/sign-out", { body: { all_others: true }, cookie }), deps)).status, 200);
    const left = (await json(await handle(req("devices", { cookie }), deps))).devices;
    assert.equal(left.length, 1);
    assert.equal(left[0].this_device, true);
  });
  it("/delete: wrong password, holds_notice by default, demo_case requested, then cancel", async () => {
    const cookie = await signedIn();
    assert.equal((await json(await handle(req("delete", { body: { password: "nope" }, cookie }), deps))).error, "wrong_password");
    const held = await handle(req("delete", { body: { password: DEMO_PASSWORD }, cookie }), deps);
    assert.equal((await json(held)).error, "holds_notice");
    const r = await json(await handle(req("delete", { body: { password: DEMO_PASSWORD, demo_case: "requested" }, cookie }), deps));
    assert.deepEqual(r, { ok: true, state: "requested" });
    assert.equal((await handle(req("delete/cancel", { method: "POST", cookie }), deps)).status, 200);
    const none = await handle(req("delete/cancel", { method: "POST", cookie }), deps);
    assert.equal((await json(none)).error, "not_found");
    const w = await json(await handle(req("delete", { body: { password: DEMO_PASSWORD, demo_case: "waiting" }, cookie }), deps));
    assert.equal(w.state, "waiting");
    assert.ok(Date.parse(w.closes_at) > clock);
  });
  it("an expired access cookie is refreshed from mt_rt", async () => {
    const cookie = await signedIn();
    const onlyRefresh = cookie.split("; ").filter((c) => c.startsWith("mt_rt=")).join("; ");
    const res = await handle(req("me", { cookie: onlyRefresh }), deps);
    assert.equal(res.status, 200);
    assert.ok(cookiesOf(res).some((c) => c.startsWith("mt_at=")));
  });
});

describe("demo mode makes no outside call", () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  beforeEach(() => {
    resetDemoWorld();
    calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      throw new Error("fetch called in demo mode");
    }) as typeof fetch;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });
  it("runs every route through onRequest with zero fetches", async () => {
    const env = { ACCOUNT_DEMO: "1" };
    const run = (r: Request) => onRequest({ request: r, env });
    await run(req("sign-up", { body: { name: "N", email: "n@example.org", password: "a-long-new-pass" } }));
    let res = await run(req("confirm", { body: { email: "n@example.org", code: DEMO_CODE } }));
    assert.equal(res.status, 200);
    let cookie = jar(res);
    await run(req("me", { cookie }));
    await run(req("devices", { cookie }));
    await run(req("devices/sign-out", { body: { all_others: true }, cookie }));
    await run(req("delete", { body: { password: DEMO_PASSWORD, demo_case: "requested" }, cookie }));
    await run(req("delete/cancel", { method: "POST", cookie }));
    await run(req("reset/request", { body: { email: "n@example.org" } }));
    res = await run(req("reset/confirm", { body: { email: "n@example.org", code: DEMO_CODE, password: "another-long-one" } }));
    cookie = jar(res, cookie);
    await run(req("sign-in", { body: { email: "n+second@example.org", password: DEMO_PASSWORD } }));
    await run(req("sign-out", { method: "POST", cookie }));
    assert.equal(calls, 0);
  });
});

// ---------------------------------------------------------------------------------------------------------
// Real mode against a fake network: what goes out, and what is logged.
// ---------------------------------------------------------------------------------------------------------

interface Seen {
  url: string;
  headers: Headers;
  body: string;
}

function fakeNet(answer: (url: string, body: any) => Response | Promise<Response>) {
  const seen: Seen[] = [];
  // Behaves like Cloudflare's fetch: called as a method of another object, it throws "Illegal invocation".
  // Node's own fetch allows that, which is how the first live run (2026-12-06) found it, not these tests.
  const f = async function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
    const url = String(input);
    const body = typeof init?.body === "string" ? init.body : "";
    seen.push({ url, headers: new Headers(init?.headers), body });
    return answer(url, body ? JSON.parse(body) : null);
  } as typeof fetch;
  return { f, seen };
}

const ENV = {
  SUPABASE_URL: "https://test-project.supabase.co",
  SUPABASE_ANON_KEY: "anon-test-key",
  ACCOUNT_KEY_PEPPER: "test-pepper-0123456789abcdef0123456789",
  ACCOUNT_SERVER_KEY: `mtas_${"ab".repeat(32)}`,
};

const j = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function rpcAnswer(url: string, body: any): Response | null {
  if (url.endsWith("/rpc/note_attempt")) return j(200, { allowed: true, wait_seconds: 0, attempts: 1, max_attempts: 10 });
  if (url.endsWith("/rpc/attempt_limit_reached")) return j(200, false);
  if (url.endsWith("/rpc/clear_attempts")) return j(200, true);
  if (url.endsWith("/rpc/report_failure")) return new Response(null, { status: 204 });
  void body;
  return null;
}

describe("real mode (fake network)", () => {
  it("sign-up answers the same whether the sign-in service says new user or already exists", async () => {
    const answers: Response[] = [];
    for (const known of [false, true]) {
      const { f } = fakeNet((url, body) => {
        const rpc = rpcAnswer(url, body);
        if (rpc) return rpc;
        if (url.startsWith("https://api.pwnedpasswords.com/")) return new Response("0000000000000000000000000000000000A:0\n", { status: 200 });
        if (url.endsWith("/auth/v1/signup"))
          return known ? j(422, { code: 422, error_code: "user_already_exists", msg: "User already registered" }) : j(200, { id: "u1", email: body.email });
        return j(500, {});
      });
      const d = depsFor(ENV, f) as Deps;
      answers.push(await handle(req("sign-up", { body: { name: "N", email: known ? "nurul.huda@gmail.com" : "new.person@example.org", password: "a-long-new-pass" } }), d));
    }
    assert.equal(answers[0].status, answers[1].status);
    assert.deepEqual(await json(answers[0]), await json(answers[1]));
  });

  it("calls the attempt functions with the right kinds and 64-hex keys, through the account-server key", async () => {
    const { f, seen } = fakeNet((url, body) => rpcAnswer(url, body) ?? (url.includes("grant_type=password") ? j(400, { error_code: "invalid_credentials" }) : j(500, {})));
    const d = depsFor(ENV, f) as Deps;
    await handle(req("sign-in", { body: { email: "Nurul.Huda@gmail.com", password: "wrong" } }), d);
    const rpcs = seen.filter((s) => s.url.includes("/rest/v1/rpc/"));
    assert.deepEqual(
      rpcs.map((s) => [s.url.split("/rpc/")[1], JSON.parse(s.body).p_kind]),
      [
        ["note_attempt", "sign_in_net"],
        ["note_attempt", "sign_in_fail"],
      ],
    );
    for (const s of rpcs) {
      assert.match(JSON.parse(s.body).p_key_hash, /^[0-9a-f]{64}$/);
      assert.equal(s.headers.get("Content-Profile"), "account_server");
      assert.equal(s.headers.get("x-mustech-server-key"), ENV.ACCOUNT_SERVER_KEY);
      assert.equal(s.headers.get("apikey"), ENV.SUPABASE_ANON_KEY);
      // No token of any kind: the database must see the public role, never a signed role.
      assert.equal(s.headers.get("Authorization"), null);
    }
    // Different keys for address+network and address alone.
    assert.notEqual(JSON.parse(rpcs[0].body).p_key_hash, JSON.parse(rpcs[1].body).p_key_hash);
  });

  it("a right password clears sign_in_net and asks attempt_limit_reached('sign_in_fail')", async () => {
    const { f, seen } = fakeNet((url, body) => {
      const rpc = rpcAnswer(url, body);
      if (rpc) return rpc;
      if (url.includes("grant_type=password")) return j(200, { access_token: "a.b.c", refresh_token: "r", expires_in: 3600 });
      return j(500, {});
    });
    const res = await handle(req("sign-in", { body: { email: "nurul.huda@gmail.com", password: "right-password" } }), depsFor(ENV, f) as Deps);
    assert.equal(res.status, 200);
    const rpcs = seen.filter((s) => s.url.includes("/rpc/")).map((s) => [s.url.split("/rpc/")[1], JSON.parse(s.body).p_kind]);
    assert.deepEqual(rpcs, [
      ["note_attempt", "sign_in_net"],
      ["clear_attempts", "sign_in_net"],
      ["attempt_limit_reached", "sign_in_fail"],
    ]);
  });

  it("never puts an email, a password, or an address in a log line or a report_failure payload", async () => {
    const email = "nurul.huda@gmail.com";
    const password = "secret-password-xyz";
    const lines: string[] = [];
    const orig = { error: console.error, warn: console.warn, log: console.log };
    console.error = (...a: unknown[]) => lines.push(a.map(String).join(" "));
    console.warn = console.error;
    console.log = console.error;
    try {
      const { f, seen } = fakeNet((url, body) => {
        if (url.endsWith("/rpc/report_failure")) return new Response(null, { status: 204 });
        const rpc = rpcAnswer(url, body);
        if (rpc) return rpc;
        if (url.startsWith("https://api.pwnedpasswords.com/")) throw new Error(`down for ${password}`);
        return j(500, { error_code: `broken ${email}`, msg: `failed for ${email} at ${IP}` });
      });
      const d = depsFor(ENV, f) as Deps;
      const routes: Request[] = [
        req("sign-up", { body: { name: "Nurul", email, password } }),
        req("sign-in", { body: { email, password } }),
        req("confirm", { body: { email, code: "123456" } }),
        req("reset/request", { body: { email } }),
        req("reset/confirm", { body: { email, code: "123456", password } }),
      ];
      for (const r of routes) await handle(r, d);
      const reports = seen.filter((s) => s.url.endsWith("/rpc/report_failure")).map((s) => s.body);
      assert.ok(reports.length >= 5, "failures were reported");
      assert.ok(lines.length >= 5, "failures were logged");
      for (const text of [...reports, ...lines]) {
        assert.ok(!text.toLowerCase().includes("nurul"), `email in: ${text}`);
        assert.ok(!text.includes("@"), `at-sign in: ${text}`);
        assert.ok(!text.includes(password), `password in: ${text}`);
        assert.ok(!text.includes(IP), `address in: ${text}`);
        assert.ok(!text.includes("123456"), `code in: ${text}`);
      }
    } finally {
      Object.assign(console, orig);
    }
  });

  it("a failed leak check does not block sign-up when the length rule is met", async () => {
    const { f } = fakeNet((url, body) => {
      const rpc = rpcAnswer(url, body);
      if (rpc) return rpc;
      if (url.startsWith("https://api.pwnedpasswords.com/")) return new Response("busy", { status: 503 });
      if (url.endsWith("/auth/v1/signup")) return j(200, { id: "u1" });
      return j(500, {});
    });
    const orig = console.error;
    console.error = () => {};
    try {
      const res = await handle(req("sign-up", { body: { name: "N", email: "n@example.org", password: "a-long-new-pass" } }), depsFor(ENV, f) as Deps);
      assert.deepEqual(await json(res), { ok: true, next: "confirm" });
    } finally {
      console.error = orig;
    }
  });

  it("a leaked password is refused (k-anonymity: only 5 hex characters leave)", async () => {
    // SHA-1("a-long-new-pass") is worked out here so the fake can list it.
    const hash = Buffer.from(await crypto.subtle.digest("SHA-1", new TextEncoder().encode("a-long-new-pass"))).toString("hex").toUpperCase();
    const { f, seen } = fakeNet((url, body) => {
      const rpc = rpcAnswer(url, body);
      if (rpc) return rpc;
      if (url.startsWith("https://api.pwnedpasswords.com/")) return new Response(`${hash.slice(5)}:12\r\n`, { status: 200 });
      return j(500, {});
    });
    const res = await handle(req("sign-up", { body: { name: "N", email: "n@example.org", password: "a-long-new-pass" } }), depsFor(ENV, f) as Deps);
    assert.equal((await json(res)).error, "weak_password");
    const hibp = seen.find((s) => s.url.startsWith("https://api.pwnedpasswords.com/"))!;
    assert.equal(hibp.url, `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
    assert.equal(hibp.headers.get("Add-Padding"), "true");
  });

  it("never sends the service-role key: only the anon key goes out", async () => {
    const { f, seen } = fakeNet((url, body) => rpcAnswer(url, body) ?? j(400, { error_code: "invalid_credentials" }));
    await handle(req("sign-in", { body: { email: "n@example.org", password: "x" } }), depsFor(ENV, f) as Deps);
    for (const s of seen) if (s.url.startsWith(ENV.SUPABASE_URL)) assert.equal(s.headers.get("apikey"), ENV.SUPABASE_ANON_KEY);
  });

  it("answers unavailable when the configuration is incomplete", async () => {
    const orig = console.error;
    console.error = () => {};
    try {
      const res = await onRequest({ request: req("me"), env: {} });
      assert.equal(res.status, 503);
    } finally {
      console.error = orig;
    }
  });
});

describe("helpers", () => {
  it("networkOf: IPv4 whole, IPv6 /64, mapped IPv4", () => {
    assert.equal(networkOf("203.0.113.45"), "v4:203.0.113.45");
    assert.equal(networkOf("2001:db8:1:2:3:4:5:6"), "v6:2001:0db8:0001:0002::/64");
    assert.equal(networkOf("2001:db8:1:2::9"), networkOf("2001:0db8:0001:0002:ffff::1"));
    assert.equal(networkOf("::ffff:203.0.113.45"), "v4:203.0.113.45");
    assert.equal(networkOf("not an ip"), null);
    assert.equal(networkOf(null), null);
  });
  it("safeCode and safePayload drop anything personal", () => {
    assert.equal(safeCode("auth_http_500"), "auth_http_500");
    assert.equal(safeCode("x@y.z"), null);
    assert.equal(safeCode("123456"), null);
    assert.equal(safeCode("ip_203.0.113.45"), null);
    assert.deepEqual(safePayload({ route: "sign_in", who: "a@b.c", n: 3 }), { route: "sign_in", n: 3, dropped: 1 });
  });
  it("serverRpc sends the account-server key to the account_server schema and signs nothing", async () => {
    const { f, seen } = fakeNet(() => j(200, true));
    const key = `mtas_${"cd".repeat(32)}`;
    await makeServerRpc({ url: "https://p.supabase.co", anonKey: "k", serverKey: key, fetch: f })("clear_attempts", {});
    assert.equal(seen[0].url, "https://p.supabase.co/rest/v1/rpc/clear_attempts");
    assert.equal(seen[0].headers.get("x-mustech-server-key"), key);
    assert.equal(seen[0].headers.get("Content-Profile"), "account_server");
    assert.equal(seen[0].headers.get("Authorization"), null);
  });
  it("a missing or misshapen account-server key leaves the server unavailable, and its value is never logged", async () => {
    const lines: string[] = [];
    const orig = { log: console.log, warn: console.warn, error: console.error };
    console.log = console.warn = console.error = (...a: unknown[]) => void lines.push(a.map(String).join(" "));
    try {
      for (const bad of [undefined, "", "short", "s".repeat(40), `mtas_${"AB".repeat(32)}`, `mtas_${"ab".repeat(31)}`]) {
        const out = depsFor({ ...ENV, ACCOUNT_SERVER_KEY: bad }, fetch);
        assert.ok(out instanceof Response, `accepted: ${String(bad)}`);
        assert.equal((out as Response).status, 503);
      }
    } finally {
      Object.assign(console, orig);
    }
    assert.ok(lines.some((l) => l.includes("missing_ACCOUNT_SERVER_KEY")));
    assert.ok(!lines.some((l) => l.includes("s".repeat(40)) || l.includes("AB".repeat(32))));
  });
});

// ---------------------------------------------------------------------------------------------------------
// The Send Email hook and the account's emails (slice 2)
// ---------------------------------------------------------------------------------------------------------
import { handleHook, senderFor, verifyHook, cloudflareSender, previewPage } from "../../functions/api/account/_lib/hook.ts";
import { planEmails, sampleEmail, SAMPLE_KINDS } from "../../functions/api/account/_lib/emails.ts";

const HOOK_KEY = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
const HOOK_SECRET = `v1,whsec_${HOOK_KEY}`;
const T0 = 1795000000;

async function sign(body: string, ts = T0, id = "msg_1", key = HOOK_KEY): Promise<Record<string, string>> {
  const k = await crypto.subtle.importKey("raw", Buffer.from(key, "base64"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${ts}.${body}`))).toString("base64");
  return { "webhook-id": id, "webhook-timestamp": String(ts), "webhook-signature": `v1,${mac}` };
}

function hookWorld(send: "ok" | "fail" | "none" = "ok") {
  const sent: { to: string; subject: string; text: string; html: string }[] = [];
  const reports: { type: string; payload: Record<string, unknown> }[] = [];
  return {
    sent,
    reports,
    deps: {
      secret: HOOK_SECRET,
      send:
        send === "none"
          ? null
          : async (m: { to: string; rendered: { subject: string; text: string; html: string } }) => {
              if (send === "fail") return { kind: "failed" as const, code: "email_http_500" };
              sent.push({ to: m.to, ...m.rendered });
              return { kind: "sent" as const };
            },
      reporter: { report: async (type: string, payload: Record<string, unknown> = {}) => void reports.push({ type, payload }) },
      now: () => new Date(T0 * 1000),
      firstSeen: async (idHash: string) => {
        if (seenDown.on) throw new Error("seen_http_503");
        assert.match(idHash, /^[0-9a-f]{64}$/);
        if (seenIds.has(idHash)) return false;
        seenIds.add(idHash);
        return true;
      },
    },
  };
}
const seenIds = new Set<string>();
const seenDown = { on: false };
let msgN = 0;

const hookBody = (type: string, extra: Record<string, unknown> = {}, user: Record<string, unknown> = {}) =>
  JSON.stringify({
    user: { email: "nurul.huda@example.test", user_metadata: { name: "Nurul <b>Huda</b>" }, ...user },
    email_data: { token: "482913", token_hash: "hash-abcdef", redirect_to: "https://evil.example/x", site_url: "https://mustechgroup.com", email_action_type: type, ...extra },
  });

async function post(w: ReturnType<typeof hookWorld>, body: string, headers?: Record<string, string>) {
  return handleHook(
    new Request("https://mustechgroup.com/api/account/hooks/send-email", { method: "POST", body, headers: headers ?? (await sign(body, T0, `msg_auto_${++msgN}`)) }),
    w.deps,
  );
}

describe("send-email hook", () => {
  it("sends the code for sign-up, reset, and sign-in, with no link and no typed name", async () => {
    for (const type of ["signup", "recovery", "magiclink", "reauthentication"]) {
      const w = hookWorld();
      const res = await post(w, hookBody(type));
      assert.equal(res.status, 200, type);
      assert.deepEqual(await res.json(), {});
      assert.equal(w.sent.length, 1);
      const m = w.sent[0];
      assert.equal(m.to, "nurul.huda@example.test");
      assert.ok(m.text.includes("482913") && m.html.includes("482913"));
      for (const part of [m.subject, m.text, m.html]) {
        assert.ok(!/hash-abcdef|evil\.example|Nurul|Huda|href=|https?:/i.test(part.replace("https://mustechgroup.com/brand/mustech-emblem-trim.png", "")), `${type}: a link, a hash, or a name is in the email`);
        assert.ok(!part.includes(String.fromCharCode(0x2014)), "an em-dash");
      }
      assert.ok(!m.subject.includes("482913"), "the code is in the subject");
      assert.equal(w.reports.length, 0);
    }
  });

  it("refuses an unsigned, wrongly signed, stale, or altered call, sends nothing, and reports nothing to the database", async () => {
    const body = hookBody("signup");
    const good = await sign(body);
    const cases: Record<string, string>[] = [
      {},
      { ...good, "webhook-signature": "v1,AAAA" },
      await sign(body, T0, "msg_1", Buffer.from("another-key-another-key-another-").toString("base64")),
      await sign(body, T0 - 301),
      await sign(body, T0 + 301),
      { ...good, "webhook-id": "msg_2" },
      { ...good, "webhook-timestamp": "not-a-number" },
    ];
    for (const h of cases) {
      const w = hookWorld();
      assert.equal((await post(w, body, h)).status, 401);
      assert.equal(w.sent.length + w.reports.length, 0);
    }
    const w = hookWorld();
    assert.equal((await post(w, body.replace("482913", "111111"), good)).status, 401);
    assert.equal(w.sent.length, 0);
    // An entry with anything after a second comma is not accepted (S2K-05).
    const w2 = hookWorld();
    assert.equal((await post(w2, body, { ...good, "webhook-signature": `${good["webhook-signature"]},extra` })).status, 401);
    assert.equal(await verifyHook(undefined, { id: "a", timestamp: String(T0), signature: "v1,x" }, body, T0), false);
    assert.equal(await verifyHook("v1,whsec_", { id: "a", timestamp: String(T0), signature: "v1,x" }, body, T0), false);
    assert.equal(await verifyHook("v1,whsec_!!!!", { id: "a", timestamp: String(T0), signature: "v1,x" }, body, T0), false);
  });

  it("accepts any one of several signatures, as during a change of secret", async () => {
    const body = hookBody("signup");
    const h = await sign(body);
    const w = hookWorld();
    assert.equal((await post(w, body, { ...h, "webhook-signature": `v1,AAAA ${h["webhook-signature"]}` })).status, 200);
  });

  it("refuses and reports a kind it does not write, a code that is not six digits, and a missing address", async () => {
    const cases: [string, string][] = [
      [hookBody("invite"), "hook_email_kind_unknown"],
      [hookBody("some_new_kind"), "hook_email_kind_unknown"],
      [hookBody("signup", { token: "48291" }), "hook_email_incomplete"],
      [hookBody("signup", { token: "<b>1</b>" }), "hook_email_incomplete"],
      [hookBody("signup", { token: undefined }), "hook_email_incomplete"],
      [hookBody("recovery", {}, { email: "not an address" }), "hook_email_incomplete"],
    ];
    for (const [body, type] of cases) {
      const w = hookWorld();
      assert.equal((await post(w, body)).status, 422);
      assert.equal(w.sent.length, 0);
      assert.equal(w.reports[0].type, type);
      assert.ok(!JSON.stringify(w.reports).includes("example.test") && !JSON.stringify(w.reports).includes("48291"));
    }
    const w = hookWorld();
    const bad = "{not json";
    assert.equal((await post(w, bad)).status, 400);
    assert.equal(w.reports[0].type, "hook_bad_payload");
  });

  it("says so when the email cannot be sent, so the page can say try again", async () => {
    const f = hookWorld("fail");
    assert.equal((await post(f, hookBody("signup"))).status, 502);
    assert.deepEqual(f.reports[0], { type: "hook_email_failed", payload: { kind: "signup", reason: "email_http_500" } });
    const n = hookWorld("none");
    assert.equal((await post(n, hookBody("signup"))).status, 503);
    assert.equal(n.reports[0].type, "hook_sender_not_configured");
    const w = hookWorld();
    assert.equal((await handleHook(new Request("https://x.test/api/account/hooks/send-email"), w.deps)).status, 405);
  });

  it("a copy of a signed call is answered as done and sends nothing (S2K-05)", async () => {
    const body = hookBody("signup");
    const h = await sign(body, T0, "msg_replay");
    const w = hookWorld();
    for (let i = 0; i < 5; i++) assert.equal((await post(w, body, h)).status, 200);
    assert.equal(w.sent.length, 1);
    assert.equal(w.reports.filter((r) => r.type === "hook_call_repeated").length, 4);
    // The record cannot be reached: nothing is sent, and the page is told to try again.
    seenDown.on = true;
    try {
      const d = hookWorld();
      assert.equal((await post(d, body)).status, 503);
      assert.equal(d.sent.length, 0);
      assert.equal(d.reports[0].type, "hook_seen_check_failed");
    } finally {
      seenDown.on = false;
    }
  });

  it("a missing or broken hook secret is named as such, and nothing is sent (S2K-11)", async () => {
    for (const secret of [undefined, "", "v1,whsec_!!!!", "v1,whsec_c2hvcnQ="]) {
      const w = hookWorld();
      const res = await handleHook(
        new Request("https://x.test/api/account/hooks/send-email", { method: "POST", body: hookBody("signup"), headers: await sign(hookBody("signup")) }),
        { ...w.deps, secret },
      );
      assert.equal(res.status, 503);
      assert.equal(w.sent.length + w.reports.length, 0);
    }
  });

  it("changing the account's email is not built: those kinds are refused and reported, and odd kinds cannot crash it (S2K-01, S2K-10, S2K-11)", async () => {
    for (const type of ["email_change", "email_changed_notification", "toString", "constructor", "__proto__", "hasOwnProperty"]) {
      assert.deepEqual(planEmails({ user: { email: "a@example.test" }, email_data: { email_action_type: type, token: "123456" } }), []);
      const w = hookWorld();
      assert.equal((await post(w, hookBody(type))).status, 422);
      assert.equal(w.reports[0].type, "hook_email_kind_unknown");
    }
  });

  it("turns a stranger away before reading the body or saying anything about its settings (R2K-05)", async () => {
    const url = "https://x.test/api/account/hooks/send-email";
    const w = hookWorld();
    for (const secret of [undefined, HOOK_SECRET]) {
      const res = await handleHook(new Request(url, { method: "POST", body: "x" }), { ...w.deps, secret });
      assert.equal(res.status, 401);
      assert.ok(!(await res.text()).includes("configured"));
    }
    const big = "a".repeat(70 * 1024);
    const h = await sign(big, T0, "msg_big");
    assert.equal((await handleHook(new Request(url, { method: "POST", body: big, headers: h }), w.deps)).status, 413);
    // A body longer than it says it is: reading stops at the limit.
    const lying = new Request(url, { method: "POST", body: big, headers: { ...h, "content-length": "10" } });
    assert.equal((await handleHook(lying, w.deps)).status, 413);
    assert.equal(w.sent.length + w.reports.length, 0);
  });

  it("no answer ever carries Retry-After, so a failed send is never sent back as a copy (R2K-02)", async () => {
    const body = hookBody("signup");
    for (const mode of ["ok", "fail", "none"] as const) {
      const w = hookWorld(mode);
      assert.equal((await post(w, body)).headers.get("Retry-After"), null);
    }
    seenDown.on = true;
    try {
      assert.equal((await post(hookWorld(), body)).headers.get("Retry-After"), null);
    } finally {
      seenDown.on = false;
    }
  });

  it("reports after the answer when it can, so a slow log never holds the hook up (S2K-07)", async () => {
    const w = hookWorld("fail");
    const held: Promise<unknown>[] = [];
    let release!: () => void;
    const slow = new Promise<void>((r) => (release = r));
    const res = await handleHook(
      new Request("https://x.test/api/account/hooks/send-email", { method: "POST", body: hookBody("signup"), headers: await sign(hookBody("signup"), T0, "msg_slow") }),
      { ...w.deps, reporter: { report: async (type: string) => { await slow; w.reports.push({ type, payload: {} }); } }, later: (p) => void held.push(p) },
    );
    assert.equal(res.status, 502);
    assert.equal(w.reports.length, 0);
    release();
    await Promise.all(held);
    assert.equal(w.reports[0].type, "hook_email_failed");
  });

  it("a notice has no code and tells the person to type the address themselves", async () => {
    const w = hookWorld();
    assert.equal((await post(w, hookBody("password_changed_notification", { token: "" }))).status, 200);
    assert.ok(w.sent[0].text.includes("mustechgroup.com/account") && !/\d{6}/.test(w.sent[0].text));
    // The address is plain text to type, never a link, and mail programs are kept from making it one.
    assert.ok(w.sent[0].html.includes("mustechgroup<span>.</span>com<span>/</span>account") && !w.sent[0].html.includes("mustechgroup.com/account") && !/href=|<a /.test(w.sent[0].html));
  });

  it("sends through Cloudflare from send.mustechgroup.com only, and keeps the token and the address out of the logs", async () => {
    const { f, seen } = fakeNet(() => j(200, { success: true }));
    const send = senderFor({ CLOUDFLARE_ACCOUNT_ID: "acc123", CLOUDFLARE_EMAIL_TOKEN: "tok-secret" }, f)!;
    const r = await send({ to: "a@example.test", rendered: sampleEmail("signup")! });
    assert.deepEqual(r, { kind: "sent" });
    assert.equal(seen[0].url, "https://api.cloudflare.com/client/v4/accounts/acc123/email/sending/send");
    assert.equal(seen[0].headers.get("Authorization"), "Bearer tok-secret");
    const sentBody = JSON.parse(seen[0].body);
    assert.deepEqual(sentBody.from, { address: "account@send.mustechgroup.com", name: "MusTech account" });
    assert.deepEqual(sentBody.to, ["a@example.test"]);
    assert.equal(senderFor({ CLOUDFLARE_ACCOUNT_ID: "a" }), null);
    assert.equal(senderFor({ CLOUDFLARE_ACCOUNT_ID: "a", CLOUDFLARE_EMAIL_TOKEN: "t", ACCOUNT_EMAIL_FROM: "account@mustechgroup.com" }), null);
    const bad = cloudflareSender("a", "t", "account@send.mustechgroup.com", (async () => j(400, { errors: [{ message: "a@example.test refused" }] })) as typeof fetch);
    assert.deepEqual(await bad({ to: "a@example.test", rendered: sampleEmail("signup")! }), { kind: "failed", code: "email_http_400" });
    const down = cloudflareSender("a", "t", "account@send.mustechgroup.com", (async () => { throw new Error("down"); }) as typeof fetch);
    assert.deepEqual(await down({ to: "a@example.test", rendered: sampleEmail("signup")! }), { kind: "failed", code: "email_unreachable" });
  });

  it("every sample letter renders, in both forms, with nothing left unfilled", async () => {
    for (const k of SAMPLE_KINDS) {
      const s = sampleEmail(k)!;
      assert.ok(s, k);
      assert.ok(!/undefined|null|\{\{|\[object/.test(s.subject + s.text + s.html), k);
      assert.ok(s.html.startsWith("<!doctype html>") && s.text.includes("MusTech Group Pte. Ltd., Singapore"));
    }
    const page = await previewPage(new URL("https://x.test/api/account/hooks/email-preview?kind=signup")).text();
    assert.ok(page.includes("Your MusTech account code"));
    assert.equal(previewPage(new URL("https://x.test/p?kind=<script>")).status, 200);
    assert.ok(!(await previewPage(new URL("https://x.test/p?kind=%3Cscript%3E")).text()).includes("<script>"));
  });
});

describe("slice 2 review, round 2", () => {
  const unconfirmed = (url: string) => (url.includes("grant_type=password") ? j(400, { error_code: "email_not_confirmed" }) : null);

  it("an unconfirmed sign-in past the email cap says wait, and sends nothing (R2K-03)", async () => {
    const { f, seen } = fakeNet((url, body) => {
      if (url.endsWith("/rpc/note_attempt") && body.p_kind === "sign_up") return j(200, { allowed: false, wait_seconds: 900, attempts: 4, max_attempts: 3 });
      return rpcAnswer(url, body) ?? unconfirmed(url) ?? j(200, {});
    });
    const res = await handle(req("sign-in", { body: { email: "a@example.test", password: "right-password-1" } }), depsFor(ENV, f) as Deps);
    assert.equal(res.status, 429);
    assert.equal(((await res.json()) as { retry_after_seconds: number }).retry_after_seconds, 900);
    assert.ok(!seen.some((s) => s.url.includes("/auth/v1/resend")));
  });

  it("an unconfirmed sign-in whose code email fails says try again (S2K-06)", async () => {
    const { f } = fakeNet((url, body) => rpcAnswer(url, body) ?? unconfirmed(url) ?? (url.includes("/auth/v1/resend") ? j(500, {}) : j(200, {})));
    const res = await handle(req("sign-in", { body: { email: "a@example.test", password: "right-password-1" } }), depsFor(ENV, f) as Deps);
    assert.equal(res.status, 503);
  });

  it("a right password still signs in when the count cannot be cleared (S2K-11)", async () => {
    const { f, seen } = fakeNet((url, body) => {
      if (url.endsWith("/rpc/clear_attempts")) return j(500, {});
      if (url.includes("grant_type=password")) return j(200, { access_token: "at.e30.x", refresh_token: "rt", expires_in: 3600, user: { id: "u" } });
      return rpcAnswer(url, body) ?? j(200, {});
    });
    const res = await handle(req("sign-in", { body: { email: "a@example.test", password: "right-password-1" } }), depsFor(ENV, f) as Deps);
    assert.equal(res.status, 200);
    const report = seen.filter((s) => s.url.endsWith("/rpc/report_failure")).map((s) => JSON.parse(s.body));
    assert.ok(report.some((r) => r.p_error_type === "attempt_clear_failed"));
    assert.ok(report.every((r) => !("p_service" in r)));
  });
});
