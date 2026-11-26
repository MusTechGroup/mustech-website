"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Mail } from "lucide-react";
import {
  api,
  clearPending,
  errorText,
  looksLikeEmail,
  parsePending,
  readLastUsed,
  readPendingRaw,
  savePending,
  type LastUsed,
} from "../_lib/api";
import {
  ErrorText,
  PasswordField,
  STROKE,
  SubmitButton,
  TextField,
  useBrowserValue,
  useFocusOn,
  useSignedInRedirect,
} from "../_components/ui";

type Answer = { method?: "password"; next?: "second_step" };

export default function SignIn() {
  useSignedInRedirect();
  const last = (useBrowserValue(readLastUsed) ?? null) as LastUsed;
  const raw = useBrowserValue(readPendingRaw);
  // Coming back from the code screen to ask for a new code: start at the password step.
  const pending = parsePending(raw);
  const resumeEmail = pending?.purpose === "sign_in" ? pending.email : null;
  // The form reads these once, when it mounts in the browser; later storage changes do not remount it.
  return <SignInForm key={raw === undefined ? "prerender" : "browser"} last={last} resumeEmail={resumeEmail} />;
}

function SignInForm({ last, resumeEmail }: { last: LastUsed; resumeEmail: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "password">(resumeEmail ? "password" : "email");
  const [email, setEmail] = useState(resumeEmail ?? "");
  const [password, setPassword] = useState("");
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  useFocusOn(step === "password" ? pwRef : emailRef, step);

  function toPassword(e: FormEvent) {
    e.preventDefault();
    if (!looksLikeEmail(email)) {
      setEmailErr("Type your email address, like name@example.com.");
      emailRef.current?.focus();
      return;
    }
    setEmailErr(null);
    setEmail(email.trim());
    setStep("password");
  }

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setFormErr(null);
    if (!password) {
      setPwErr("Type your password.");
      pwRef.current?.focus();
      return;
    }
    setPwErr(null);
    setBusy(true);
    const r = await api<Answer>("/sign-in", { body: { email, password } });
    setBusy(false);
    if (r.ok) {
      if (r.next === "second_step") {
        if (!savePending({ email, purpose: "sign_in" })) {
          setFormErr("This browser blocks the storage we need to carry your email to the next step. Allow site data, then try again.");
          return;
        }
        router.push("/account/confirm");
        return;
      }
      clearPending();
      router.replace("/account");
      return;
    }
    if (r.error === "wrong_password") {
      setPwErr(r.message || "That password is not right. Try again, or reset it below.");
      setPassword("");
      pwRef.current?.focus();
      return;
    }
    setFormErr(errorText(r));
  }

  function notYou() {
    setStep("email");
    setPassword("");
    setPwErr(null);
    setFormErr(null);
  }

  if (step === "email") {
    return (
      <div className="ac-narrow">
        <div className="ac-panel ac-pad ac-rise">
          <h1 className="ac-h1">Sign in</h1>
          <p className="ac-lead">One account for every MusTech service.</p>
          <form onSubmit={toPassword} noValidate>
            <TextField
              id="email"
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(v) => {
                setEmail(v);
                if (emailErr) setEmailErr(null);
              }}
              error={emailErr}
              inputRef={emailRef}
            />
            <SubmitButton busy={false} busyLabel="">
              Continue
            </SubmitButton>
          </form>
          <div className="ac-links">
            <Link href="/account/create">Create an account</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ac-narrow">
      <div className="ac-panel ac-pad ac-rise">
        <h1 className="ac-h1">Welcome back</h1>
        <p className="ac-lead">
          <b>{email}</b>
          <button type="button" className="ac-linkbtn ac-inline-link" onClick={notYou}>
            Not you?
          </button>
        </p>
        {last ? (
          <div className="ac-last">
            {last === "password" ? (
              <KeyRound className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            ) : (
              <Mail className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            )}
            <span>
              Last time on this device you used <b>{last === "password" ? "your password" : "a code from your email"}</b>.
            </span>
          </div>
        ) : null}
        <form onSubmit={signIn} noValidate>
          {/* Lets password managers pair the saved password with this email. */}
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <PasswordField
            id="password"
            label="Password"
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
          <SubmitButton busy={busy} busyLabel="Signing in">
            Sign in
          </SubmitButton>
        </form>
        <div className="ac-links">
          <Link href="/account/forgot">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}
