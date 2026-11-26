"use client";

import { CircleAlert } from "lucide-react";
import { STROKE } from "./ui";

export default function LoadError({ what, message, onRetry }: { what: string; message: string; onRetry: () => void }) {
  return (
    <div className="ac-rise">
      <div className="ac-callout ac-callout-error" role="alert">
        <CircleAlert className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
        <div>
          <p>
            <b>We could not load {what}.</b>
          </p>
          <p>{message}</p>
        </div>
      </div>
      <button type="button" className="ac-btn ac-btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
