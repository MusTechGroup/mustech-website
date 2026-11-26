"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, clearPending, errorText, looksLikeEmail, MIN_PASSWORD } from "../_lib/api";
import { ErrorText, OkText, PasswordField, SubmitButton, TextField, useFocusOn } from "../_components/ui";

// Signed-in people reach this page too, from "Change" beside the password, so it does not send them away.
export default function Forgot() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errs, setErrs] = useState<{ email?: string; code?: string; password?: string }>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  useFocusOn(step === "code" ? codeRef : emailRef, step);

  async function request(e: FormEvent) {
    e.preventDefault();
    setFormErr(null);
    if (!looksLikeEmail(email)) {
      setErrs({ email: "Type your email address, like name@example.com." });
      emailRef.current?.focus();
      return;
    }
    setErrs({});
    setBusy(true);
    const clean = email.trim();
    const r = await api("/reset/request", { body: { email: clean } });
    setBusy(false);
    if (r.ok) {
      setEmail(clean);
      setStep("code");
      return;
    }
    setFormErr(errorText(r));
  }

  async function resend() {
    setResent(null);
    setFormErr(null);
    setResending(true);
    const r = await api("/reset/request", { body: { email } });
    setResending(false);
    if (r.ok) {
      setResent("We sent a new code. The one before it no longer works.");
      setCode("");
      codeRef.current?.focus();
      return;
    }
    setFormErr(errorText(r));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setFormErr(null);
    setResent(null);
    const digits = code.replace(/\D/g, "");
    const next: typeof errs = {};
    if (digits.length !== 6) next.code = "Type the 6 digits from the email.";
    if (password.length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrs(next);
    if (next.code) return codeRef.current?.focus();
    if (next.password) return pwRef.current?.focus();

    setBusy(true);
    const r = await api("/reset/confirm", { body: { email, code: digits, password } });
    setBusy(false);
    if (r.ok) {
      clearPending();
      router.replace("/account");
      return;
    }
    if (r.error === "wrong_code") {
      setErrs({ code: r.message });
      codeRef.current?.focus();
      return;
    }
    if (r.error === "weak_password") {
      setErrs({ password: r.message });
      pwRef.current?.focus();
      return;
    }
    setFormErr(errorText(r));
  }

  if (step === "email") {
    return (
      <div className="ac-narrow">
        <div className="ac-panel ac-pad ac-rise">
          <h1 className="ac-h1">Reset your password</h1>
          <p className="ac-lead">Type the email you sign in with. We send it a code, and you choose a new password.</p>
          <form onSubmit={request} noValidate>
            <TextField
              id="email"
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(v) => {
                setEmail(v);
                if (errs.email) setErrs({});
              }}
              error={errs.email}
              inputRef={emailRef}
            />
            {formErr ? (
              <div className="ac-formerr">
                <ErrorText>{formErr}</ErrorText>
              </div>
            ) : null}
            <SubmitButton busy={busy} busyLabel="Sending the code">
              Send code
            </SubmitButton>
          </form>
          <div className="ac-links">
            <Link href="/account/sign-in">Back to sign in</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ac-narrow">
      <div className="ac-panel ac-pad ac-rise">
        <h1 className="ac-h1">Reset your password</h1>
        <p className="ac-lead">
          We sent a code to <b>{email}</b>. Type it here with your new password.
        </p>
        <form onSubmit={save} noValidate>
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <TextField
            id="reset-code"
            label="Code from the email"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(v) => {
              setCode(v.replace(/[^\d\s]/g, "").slice(0, 7));
              if (errs.code) setErrs({ ...errs, code: undefined });
            }}
            error={errs.code}
            inputRef={codeRef}
          />
          <PasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (errs.password) setErrs({ ...errs, password: undefined });
            }}
            help={`At least ${MIN_PASSWORD} characters.`}
            error={errs.password}
            inputRef={pwRef}
          />
          {formErr ? (
            <div className="ac-formerr">
              <ErrorText>{formErr}</ErrorText>
            </div>
          ) : null}
          {resent ? (
            <div className="ac-formerr">
              <OkText>{resent}</OkText>
            </div>
          ) : null}
          <SubmitButton busy={busy} busyLabel="Saving">
            Save and sign in
          </SubmitButton>
        </form>
        <div className="ac-links">
          <button type="button" className="ac-linkbtn" onClick={resend} disabled={resending}>
            {resending ? "Sending" : "Send a new code"}
          </button>
          <button
            type="button"
            className="ac-linkbtn"
            onClick={() => {
              setStep("email");
              setCode("");
              setPassword("");
              setErrs({});
              setFormErr(null);
              setResent(null);
            }}
          >
            Use a different email
          </button>
        </div>
      </div>
    </div>
  );
}
