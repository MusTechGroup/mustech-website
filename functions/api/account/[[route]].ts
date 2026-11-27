// Cloudflare Pages Function: every /api/account/* request. One router, in _lib/routes.ts.
// Contract: MusTech-Core/docs/account-stage3/BUILD_SLICE_1.md

import { depsFor, hookFirstSeenFor, isDemo } from "./_lib/deps.ts";
import { handleHook, previewPage, senderFor } from "./_lib/hook.ts";
import { handle, routeName } from "./_lib/routes.ts";
import type { Env } from "./_lib/types.ts";

interface PagesContext {
  request: Request;
  env: Env;
  /** Cloudflare's: keeps work running after the answer has gone. Absent in tests. */
  waitUntil?: (work: Promise<unknown>) => void;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const name = routeName(context.request.url);
  // Demo mode only: the account's emails as a person would see them. Not found anywhere else.
  if (name === "hooks/email-preview") {
    return isDemo(context.env) && context.request.method === "GET"
      ? previewPage(new URL(context.request.url))
      : new Response(null, { status: 404 });
  }
  const deps = depsFor(context.env);
  if (deps instanceof Response) return deps;
  // The sign-in service's Send Email hook. It is signed by the service, so the page's CSRF guard does not
  // apply. In demo mode nothing is sent and the hook does not exist.
  if (name === "hooks/send-email") {
    if (deps.backend.demo) return new Response(null, { status: 404 });
    return handleHook(context.request, {
      secret: context.env.ACCOUNT_EMAIL_HOOK_SECRET,
      send: senderFor(context.env),
      reporter: deps.reporter,
      now: deps.now,
      firstSeen: hookFirstSeenFor(context.env),
      later: context.waitUntil ? (work) => context.waitUntil!(work) : undefined,
    });
  }
  const res = await handle(context.request, deps);
  // Demo mode is marked on every answer, so each page can say "Demo: nothing is saved".
  if (deps.backend.demo) res.headers.set("X-Account-Demo", "1");
  return res;
};
