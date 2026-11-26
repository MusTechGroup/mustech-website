"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { api, errorText, isDemo, subscribeDemo } from "../_lib/api";
import { STROKE } from "./ui";

const SIGNED_IN_PAGES = new Set(["/account", "/account/devices", "/account/delete"]);

export default function AccountHeader() {
  const pathname = (usePathname() ?? "").replace(/\/$/, "");
  const router = useRouter();
  const demo = useSyncExternalStore(subscribeDemo, isDemo, () => false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const signedInPage = SIGNED_IN_PAGES.has(pathname);

  async function signOut() {
    setBusy(true);
    setErr(null);
    const r = await api("/sign-out", { method: "POST", body: {} });
    setBusy(false);
    if (r.ok || r.error === "signed_out") {
      router.replace("/account/sign-in");
      return;
    }
    setErr(`Could not sign you out. ${errorText(r)}`);
  }

  return (
    <>
      <header className="ac-head">
        <Link href="/account" className="ac-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mustech-emblem-trim.png" alt="" width={34} height={24} />
          MusTech account
        </Link>
        {signedInPage ? (
          <button type="button" className="ac-linkbtn" onClick={signOut} disabled={busy}>
            {busy ? (
              <LoaderCircle className="ac-ic ac-spin" strokeWidth={STROKE} aria-hidden="true" />
            ) : (
              <LogOut className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            )}
            {busy ? "Signing out" : "Sign out"}
          </button>
        ) : null}
      </header>
      {err ? (
        <p className="ac-head-err" role="alert">
          {err}
        </p>
      ) : null}
      {demo ? (
        <p className="ac-demo" role="status">
          Demo: nothing is saved
        </p>
      ) : null}
    </>
  );
}
