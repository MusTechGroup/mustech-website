"use client";

import Link from "next/link";
import { Download, House, KeyRound, MonitorSmartphone } from "lucide-react";
import type { ReactNode } from "react";
import { STROKE } from "./ui";

type Section = "home" | "devices";

const ITEMS = [
  { href: "/account", label: "Home", Icon: House, key: "home" },
  { href: "/account/devices", label: "Devices", Icon: MonitorSmartphone, key: "devices" },
  { href: "/account#sign-in", label: "Sign-in", Icon: KeyRound, key: "sign-in" },
  { href: "/account#your-data", label: "Your data", Icon: Download, key: "data" },
] as const;

/** The signed-in frame: a side list of sections (a row of tabs on a phone) beside the page. */
export default function AccountShell({ active, children }: { active: Section; children: ReactNode }) {
  return (
    <div className="ac-wide">
      <div className="ac-panel ac-shell">
        <nav className="ac-side" aria-label="Account sections">
          {ITEMS.map(({ href, label, Icon, key }) => (
            <Link key={key} href={href} aria-current={key === active ? "page" : undefined}>
              <Icon className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="ac-content">{children}</div>
      </div>
    </div>
  );
}
