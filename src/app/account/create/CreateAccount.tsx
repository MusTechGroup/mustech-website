"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { api, errorText, looksLikeEmail, MIN_PASSWORD, parsePending, readPendingRaw, savePending } from "../_lib/api";
import {
  ErrorText,
  PasswordField,
  STROKE,
  SubmitButton,
  TextField,
  useBrowserValue,
  useSignedInRedirect,
} from "../_components/ui";

export default function CreateAccount() {
  useSignedInRedirect();
  // Back from the code screen to change the email or ask for a new code: keep the email they typed.
  const raw = useBrowserValue(readPendingRaw);
  const pending = parsePending(raw);
  const resumeEmail = pending?.purpose === "sign_up" ? pending.email : "";
  return <CreateForm key={raw === undefined ? "prerender" : "browser"} resumeEmail={resumeEmail} />;
}

function CreateForm({ resumeEmail }: { resumeEmail: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(resumeEmail);
  const [password, setPassword] = useState("");
  const [errs, setErrs] = useState<{ name?: string; email?: string; password?: string }>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  const longEnough = password.length >= MIN_PASSWORD;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormErr(null);
    const next: typeof errs = {};
    if (!name.trim()) next.name = "Type your name, as you would like us to greet you.";
    if (!looksLikeEmail(email)) next.email = "Type your email address, like name@example.com.";
    if (!longEnough) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrs(next);
    if (next.name) return nameRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    if (next.password) return pwRef.current?.focus();

    setBusy(true);
    const clean = email.trim();
    const r = await api<{ next?: string }>("/sign-up", { body: { name: name.trim(), email: clean, password } });
    setBusy(false);
    if (r.ok) {
      if (!savePending({ email: clean, purpose: "sign_up" })) {
        setFormErr("This browser blocks the storage we need to carry your email to the next step. Allow site data, then try again.");
        return;
      }
      router.push("/account/confirm");
      return;
    }
    if (r.error === "weak_password") {
      setErrs({ password: r.message });
      pwRef.current?.focus();
      return;
    }
    setFormErr(errorText(r));
  }

  return (
    <div className="ac-narrow">
      <div className="ac-panel ac-pad ac-rise">
        <h1 className="ac-h1">Create your account</h1>
        <p className="ac-lead">It takes a minute. You use it for every MusTech product.</p>
        <form onSubmit={submit} noValidate>
          <TextField
            id="name"
            label="Your name"
            autoComplete="name"
            value={name}
            onChange={(v) => {
              setName(v);
              if (errs.name) setErrs({ ...errs, name: undefined });
            }}
            error={errs.name}
            inputRef={nameRef}
            maxLength={120}
          />
          <TextField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(v) => {
              setEmail(v);
              if (errs.email) setErrs({ ...errs, email: undefined });
            }}
            error={errs.email}
            inputRef={emailRef}
          />
          <PasswordField
            id="new-password"
            label="Password"
            autoComplete="new-password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (errs.password) setErrs({ ...errs, password: undefined });
            }}
            error={errs.password}
            inputRef={pwRef}
            help={
              <ul className="ac-rules">
                <li data-met={longEnough}>
                  {longEnough ? (
                    <Check className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
                  ) : (
                    <Circle className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
                  )}
                  At least {MIN_PASSWORD} characters
                  <span className="ac-sr">{longEnough ? ", done" : ", not yet"}</span>
                </li>
                <li>
                  <Circle className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
                  Not a password known from a leak: we check when you continue
                </li>
              </ul>
            }
          />
          {formErr ? (
            <div className="ac-formerr">
              <ErrorText>{formErr}</ErrorText>
            </div>
          ) : null}
          <SubmitButton busy={busy} busyLabel="Creating your account">
            Create account
          </SubmitButton>
        </form>
        <p className="ac-terms">
          By creating an account you agree to the <Link href="/terms">terms</Link> and the{" "}
          <Link href="/privacy-policy">privacy notice</Link>.
        </p>
        <div className="ac-links">
          <Link href="/account/sign-in">I already have an account</Link>
        </div>
      </div>
    </div>
  );
}
