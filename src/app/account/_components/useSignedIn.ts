"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorText } from "../_lib/api";

export type Load<T> = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; data: T };

/** Loads a signed-in answer. Signed out: off to sign in. Anything else wrong: an error with a retry. */
export function useSignedIn<T>(path: string) {
  const router = useRouter();
  const [load, setLoad] = useState<Load<T>>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    api<T>(path).then((r) => {
      if (!live) return;
      if (r.ok) {
        setLoad({ state: "ready", data: r as unknown as T });
      } else if (r.error === "signed_out") {
        router.replace("/account/sign-in");
      } else {
        setLoad({ state: "error", message: errorText(r) });
      }
    });
    return () => {
      live = false;
    };
  }, [path, router, attempt]);

  const retry = useCallback(() => {
    setLoad({ state: "loading" });
    setAttempt((a) => a + 1);
  }, []);

  return { load, setLoad, retry };
}
