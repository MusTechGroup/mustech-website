"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import { api, type Me } from "../_lib/api";

export const STROKE = 1.75;

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="ac-err" id={id} role="alert">
      <CircleAlert className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function OkText({ children }: { children: ReactNode }) {
  return (
    <p className="ac-ok" role="status">
      <Check className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "email";
  autoComplete?: string;
  inputMode?: "text" | "email" | "numeric";
  help?: ReactNode;
  error?: string | null;
  inputRef?: RefObject<HTMLInputElement | null>;
  maxLength?: number;
};

export function TextField({ id, label, value, onChange, type = "text", autoComplete, inputMode, help, error, inputRef, maxLength }: FieldProps) {
  const helpId = help ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="ac-field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        className="ac-input"
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        spellCheck={false}
        autoCapitalize={type === "email" ? "none" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={[helpId, errId].filter(Boolean).join(" ") || undefined}
      />
      {help ? (
        <div className="ac-help" id={helpId}>
          {help}
        </div>
      ) : null}
      {error ? <ErrorText id={errId}>{error}</ErrorText> : null}
    </div>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  help,
  error,
  inputRef,
}: Omit<FieldProps, "type" | "inputMode" | "maxLength">) {
  const [shown, setShown] = useState(false);
  const helpId = help ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="ac-field">
      <label htmlFor={id}>{label}</label>
      <div className="ac-pw">
        <input
          ref={inputRef}
          className="ac-input"
          id={id}
          name={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          spellCheck={false}
          autoCapitalize="none"
          aria-invalid={error ? true : undefined}
          aria-describedby={[helpId, errId].filter(Boolean).join(" ") || undefined}
        />
        <button type="button" onClick={() => setShown((s) => !s)} aria-controls={id} aria-pressed={shown}>
          {shown ? "Hide" : "Show"}
          <span className="ac-sr"> password</span>
        </button>
      </div>
      {help ? (
        <div className="ac-help" id={helpId}>
          {help}
        </div>
      ) : null}
      {error ? <ErrorText id={errId}>{error}</ErrorText> : null}
    </div>
  );
}

export function SubmitButton({
  busy,
  busyLabel,
  children,
  variant = "primary",
  disabled,
  type = "submit",
  onClick,
}: {
  busy: boolean;
  busyLabel: string;
  children: ReactNode;
  variant?: "primary" | "quiet" | "danger";
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      className={`ac-btn ac-btn-${variant}`}
      disabled={busy || disabled}
      aria-busy={busy || undefined}
      onClick={onClick}
    >
      {busy ? (
        <>
          <LoaderCircle className="ac-ic ac-spin" strokeWidth={STROKE} aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Six boxes for the 6-digit code. Typing moves on, backspace moves back, and a pasted code fills them all. */
export function CodeBoxes({
  value,
  onChange,
  error,
  firstRef,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  firstRef?: RefObject<HTMLInputElement | null>;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function setAt(i: number, d: string) {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").replace(/\s/g, ""));
  }

  function fill(from: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, 6 - from);
    if (!clean) return;
    const next = digits.slice();
    for (let k = 0; k < clean.length; k++) next[from + k] = clean[k];
    onChange(next.join(""));
    const focusAt = Math.min(from + clean.length, 5);
    refs.current[focusAt]?.focus();
  }

  return (
    <fieldset className="ac-code" data-invalid={error ? "true" : undefined} aria-describedby={error ? "code-err" : undefined}>
      <legend className="ac-sr">6-digit code</legend>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
            if (i === 0 && firstRef) firstRef.current = el;
          }}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={i === 0 ? 6 : 1}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) {
              fill(i, v);
              return;
            }
            setAt(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) {
              e.preventDefault();
              setAt(i - 1, "");
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowLeft" && i > 0) {
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowRight" && i < 5) {
              refs.current[i + 1]?.focus();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            fill(i, e.clipboardData.getData("text"));
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </fieldset>
  );
}

export function Skeleton({ w, h, round }: { w: string | number; h: number; round?: boolean }) {
  return <span className="ac-sk" style={{ width: w, height: h, borderRadius: round ? "50%" : undefined }} aria-hidden="true" />;
}

const noSubscribe = () => () => {};

/** A value only the browser knows (a cookie, this tab's storage). Undefined while the page is being prerendered. */
export function useBrowserValue(read: () => string | null): string | null | undefined {
  return useSyncExternalStore(noSubscribe, read, () => undefined);
}

/** On the sign-in pages: someone already signed in goes straight to their account. */
export function useSignedInRedirect() {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    api<Me>("/me").then((r) => {
      if (live && r.ok) router.replace("/account");
    });
    return () => {
      live = false;
    };
  }, [router]);
}

/** Moves focus to an element after a step changes, so keyboard and screen-reader users land in the right place. */
export function useFocusOn(ref: RefObject<HTMLElement | null>, key: unknown) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [key, ref]);
}
