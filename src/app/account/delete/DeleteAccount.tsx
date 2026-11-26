"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleUser, Clock, HandHeart, Link2 } from "lucide-react";
import { api, errorText, formatTimeOrDay, type Me } from "../_lib/api";
import LoadError from "../_components/LoadError";
import { ErrorText, PasswordField, Skeleton, STROKE, SubmitButton } from "../_components/ui";
import { useSignedIn } from "../_components/useSignedIn";

type Outcome =
  | { kind: "form" }
  | { kind: "holds_notice" }
  | { kind: "requested" }
  | { kind: "waiting"; closesAt: string | null }
  | { kind: "kept" };

type DeleteAnswer = { state?: "requested" | "waiting"; closes_at?: string };

export default function DeleteAccount() {
  const router = useRouter();
  const { load, retry } = useSignedIn<Me>("/me");
  const [outcome, setOutcome] = useState<Outcome>({ kind: "form" });
  const [understood, setUnderstood] = useState(false);
  const [password, setPassword] = useState("");
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pwRef = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormErr(null);
    if (!password) {
      setPwErr("Type your password to confirm.");
      pwRef.current?.focus();
      return;
    }
    setPwErr(null);
    setBusy(true);
    const r = await api<DeleteAnswer>("/delete", { body: { password } });
    setBusy(false);
    if (r.ok) {
      setPassword("");
      setOutcome(r.state === "waiting" ? { kind: "waiting", closesAt: r.closes_at ?? null } : { kind: "requested" });
      return;
    }
    if (r.error === "holds_notice") return setOutcome({ kind: "holds_notice" });
    if (r.error === "wrong_password") {
      setPwErr(r.message);
      setPassword("");
      pwRef.current?.focus();
      return;
    }
    if (r.error === "signed_out") return router.replace("/account/sign-in");
    setFormErr(errorText(r));
  }

  async function cancel() {
    setFormErr(null);
    setBusy(true);
    const r = await api("/delete/cancel", { method: "POST", body: {} });
    setBusy(false);
    if (r.ok) return setOutcome({ kind: "kept" });
    if (r.error === "signed_out") return router.replace("/account/sign-in");
    setFormErr(errorText(r));
  }

  let body: ReactNode = null;

  if (load.state === "loading") {
    body = (
      <div aria-busy="true">
        <span className="ac-sr">Loading</span>
        <Skeleton w="65%" h={28} />
        <div style={{ height: 18 }} />
        <Skeleton w="100%" h={110} />
        <div style={{ height: 18 }} />
        <Skeleton w="100%" h={48} />
      </div>
    );
  } else if (load.state === "error") {
    body = (
      <>
        <h1 className="ac-h1">Delete your account</h1>
        <LoadError what="your account" message={load.message} onRetry={retry} />
      </>
    );
  } else if (outcome.kind === "holds_notice" || (outcome.kind === "form" && (load.data.notices?.length ?? 0) > 0)) {
    body = (
      <div className="ac-rise">
        <h1 className="ac-h1">Delete your account</h1>
        <div className="ac-callout ac-callout-block">
          <HandHeart className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
          <div>
            <p>
              <b>You hold a funeral notice on Jenazah.</b>
            </p>
            <p>Before your account goes, hand the notice to someone in the family, or close it. The family&rsquo;s notice is never deleted by accident.</p>
          </div>
        </div>
        <div className="ac-stack">
          <a className="ac-btn ac-btn-quiet" href="https://www.jenazah.sg" target="_blank" rel="noopener noreferrer">
            Hand it over<span className="ac-sr"> (opens jenazah.sg in a new tab)</span>
          </a>
          <a className="ac-btn ac-btn-quiet" href="https://www.jenazah.sg" target="_blank" rel="noopener noreferrer">
            Close the notice<span className="ac-sr"> (opens jenazah.sg in a new tab)</span>
          </a>
        </div>
        <div className="ac-links">
          <Link href="/account">Keep my account</Link>
        </div>
      </div>
    );
  } else if (outcome.kind === "waiting") {
    const by = formatTimeOrDay(outcome.closesAt);
    body = (
      <div className="ac-rise">
        <h1 className="ac-h1">Your account is being deleted</h1>
        <div className="ac-callout ac-callout-wait">
          <Clock className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
          <div>
            <p>
              <b>A payment page you opened is still open.</b>
            </p>
            <p>Deletion starts by itself when it closes{by ? `, by ${by}` : ""}. You do not need to come back.</p>
          </div>
        </div>
        <p className="ac-lead">Changed your mind? You can stop it until then.</p>
        {formErr ? (
          <div className="ac-formerr">
            <ErrorText>{formErr}</ErrorText>
          </div>
        ) : null}
        <SubmitButton type="button" variant="quiet" busy={busy} busyLabel="Stopping it" onClick={cancel}>
          Stop the deletion
        </SubmitButton>
      </div>
    );
  } else if (outcome.kind === "requested") {
    body = (
      <div className="ac-rise">
        <h1 className="ac-h1">Your account is being deleted</h1>
        <div className="ac-callout ac-callout-wait" role="status">
          <CircleCheck className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
          <div>
            <p>
              <b>We have started deleting your account.</b>
            </p>
            <p>You do not need to do anything else.</p>
          </div>
        </div>
        <Link className="ac-btn ac-btn-quiet" href="/">
          Go to mustechgroup.com
        </Link>
      </div>
    );
  } else if (outcome.kind === "kept") {
    body = (
      <div className="ac-rise">
        <h1 className="ac-h1">Your account stays</h1>
        <p className="ac-lead" role="status">
          We stopped the deletion. Nothing has changed.
        </p>
        <Link className="ac-btn ac-btn-primary" href="/account">
          Back to your account
        </Link>
      </div>
    );
  } else {
    const me = load.data;
    body = (
      <div className="ac-rise">
        <h1 className="ac-h1">Delete your account</h1>
        <p className="ac-lead">This is what happens:</p>
        <ul className="ac-what">
          {me.jumpstart?.connected ? (
            <li>
              <Link2 className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
              <span>Jumpstart: your workspace links stop working. Payment records are kept for the accounts, as the law requires.</span>
            </li>
          ) : null}
          <li>
            <CircleUser className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            <span>Your sign-in, devices, and email are removed.</span>
          </li>
        </ul>
        <form onSubmit={submit} noValidate>
          <label className="ac-check">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
            <span>I understand this cannot be undone.</span>
          </label>
          <input type="email" name="username" autoComplete="username" value={me.email} readOnly hidden />
          <PasswordField
            id="delete-password"
            label="Your password, to confirm"
            autoComplete="current-password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (pwErr) setPwErr(null);
            }}
            error={pwErr}
            inputRef={pwRef}
          />
          {formErr ? (
            <div className="ac-formerr">
              <ErrorText>{formErr}</ErrorText>
            </div>
          ) : null}
          <SubmitButton variant="danger" busy={busy} busyLabel="Deleting" disabled={!understood}>
            Delete my account
          </SubmitButton>
          {!understood ? <p className="ac-help" style={{ marginTop: 8 }}>Tick the box above to go on.</p> : null}
        </form>
        <div className="ac-links">
          <Link href="/account">Keep my account</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ac-narrow">
      <div className="ac-panel ac-pad">{body}</div>
    </div>
  );
}
