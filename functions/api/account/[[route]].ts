// Cloudflare Pages Function: every /api/account/* request. One router, in _lib/routes.ts.
// Contract: MusTech-Core/docs/account-stage3/BUILD_SLICE_1.md

import { depsFor } from "./_lib/deps.ts";
import { handle } from "./_lib/routes.ts";
import type { Env } from "./_lib/types.ts";

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const deps = depsFor(context.env);
  if (deps instanceof Response) return deps;
  const res = await handle(context.request, deps);
  // Demo mode is marked on every answer, so each page can say "Demo: nothing is saved".
  if (deps.backend.demo) res.headers.set("X-Account-Demo", "1");
  return res;
};
