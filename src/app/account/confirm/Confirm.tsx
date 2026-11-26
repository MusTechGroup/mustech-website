"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, clearPending, errorText, parsePending, readPendingRaw, type Pending } from "../_lib/api";
import { CodeBoxes, ErrorText, Skeleton, SubmitButton, useBrowserValue } from "../_components/ui";

export default function Confirm() {
  const raw = useBrowserValue(readPendingRaw);
  // Read once when it mounts in the browser, so clearing it on success does not flash the empty state.
  return <ConfirmForm key={raw === undefined ? "prerender" : "browser"} pending={raw === undefined ? undefined : parsePending(raw)} />;
}

function ConfirmForm({ pending }: { pending: Pending | null | undefined }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pending) firstRef.current?.focus();
  }, [pending]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!pending) return;
    if (!/^\d{6}$/.test(code)) {
      setErr("Type all 6 digits from the email.");
      firstRef.current?.focus();
      return;
    }
    setErr(null);
    setBusy(true);
    const r = await api("/confirm", { body: { email: pending.email, code } });
    setBusy(false);
    if (r.ok) {
      clearPending();
      router.replace("/account");
      return;
    }
    setErr(errorText(r));
    if (r.error === "wrong_code") {
      setCode("");
      firstRef.current?.focus();
    }
  }

  if (pending === undefined) {
    return (
      <div className="ac-narrow" aria-busy="true">
        <div className="ac-panel ac-pad">
          <Skeleton w="60%" h={28} />
          <div style={{ height: 14 }} />
          <Skeleton w="90%" h={16} />
          <div style={{ height: 30 }} />
          <Skeleton w="100%" h={56} />
          <span className="ac-sr">Loading</span>
        </div>
      </div>
    );
  }

  if (pending === null) {
    return (
      <div className="ac-narrow">
        <div className="ac-panel ac-pad ac-rise">
          <h1 className="ac-h1">No code to confirm here</h1>
          <p className="ac-lead">
            This page takes the code we email you after you sign in or create an account. Start from one of those,
            and we send the code straight away.
          </p>
          <div className="ac-stack">
            <Link className="ac-btn ac-btn-primary" href="/account/sign-in">
              Sign in
            </Link>
            <Link className="ac-btn ac-btn-quiet" href="/account/create">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const back = pending.purpose === "sign_up" ? "/account/create" : "/account/sign-in";

  return (
    <div className="ac-narrow">
      <div className="ac-panel ac-pad ac-rise">
        <h1 className="ac-h1">Check your email</h1>
        <p className="ac-lead">
          We sent a 6-digit code to <b>{pending.email}</b>. It works for a short while only.
        </p>
        <form onSubmit={submit} noValidate>
          <CodeBoxes
            value={code}
            onChange={(v) => {
              setCode(v);
              if (err) setErr(null);
            }}
            error={err}
            firstRef={firstRef}
          />
          <div style={{ minHeight: 8, marginBottom: 12 }}>{err ? <ErrorText id="code-err">{err}</ErrorText> : null}</div>
          <SubmitButton busy={busy} busyLabel="Checking the code">
            Confirm
          </SubmitButton>
        </form>
        <div className="ac-links">
          <Link href={back}>Send a new code</Link>
          <Link
            href={back}
            onClick={() => {
              if (pending.purpose === "sign_in") clearPending();
            }}
          >
            Change email
          </Link>
        </div>
        <p className="ac-help">
          {pending.purpose === "sign_up"
            ? "For a new code, go back, type your name and password again, and press Create account."
            : "For a new code, go back and type your password again."}
        </p>
      </div>
    </div>
  );
}
