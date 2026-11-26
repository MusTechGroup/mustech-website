"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Laptop, Smartphone, Tablet } from "lucide-react";
import { api, errorText, formatDay, type Device } from "../_lib/api";
import AccountShell from "../_components/AccountShell";
import LoadError from "../_components/LoadError";
import { ErrorText, OkText, Skeleton, STROKE, SubmitButton } from "../_components/ui";
import { useSignedIn } from "../_components/useSignedIn";

const ICONS = { phone: Smartphone, tablet: Tablet, computer: Laptop } as const;

export default function Devices() {
  const router = useRouter();
  const { load, setLoad, retry } = useSignedIn<{ devices: Device[] }>("/devices");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<{ id: string; message: string } | null>(null);
  const [allBusy, setAllBusy] = useState(false);
  const [allErr, setAllErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const devices = load.state === "ready" && Array.isArray(load.data.devices) ? sortDevices(load.data.devices) : [];
  const others = devices.filter((d) => !d.this_device);

  function keep(list: Device[]) {
    setLoad({ state: "ready", data: { devices: list } });
  }

  async function signOutOne(d: Device) {
    setBusyId(d.id);
    setRowErr(null);
    setAllErr(null);
    setDone(null);
    const r = await api("/devices/sign-out", { body: { id: d.id } });
    setBusyId(null);
    if (r.ok || r.error === "not_found") {
      keep(devices.filter((x) => x.id !== d.id));
      setDone(`${d.label} is signed out.`);
      return;
    }
    if (r.error === "signed_out") return router.replace("/account/sign-in");
    setRowErr({ id: d.id, message: errorText(r) });
  }

  async function signOutOthers() {
    setAllBusy(true);
    setAllErr(null);
    setRowErr(null);
    setDone(null);
    const r = await api("/devices/sign-out", { body: { all_others: true } });
    setAllBusy(false);
    if (r.ok) {
      keep(devices.filter((x) => x.this_device));
      setDone("Every other device is signed out.");
      return;
    }
    if (r.error === "signed_out") return router.replace("/account/sign-in");
    setAllErr(errorText(r));
  }

  return (
    <AccountShell active="devices">
      <h1 className="ac-h1">Signed-in devices</h1>
      <p className="ac-lead">
        If you do not recognise one, sign it out and <Link href="/account/forgot">change your password</Link>.
      </p>

      {load.state === "loading" ? <DevicesSkeleton /> : null}
      {load.state === "error" ? <LoadError what="your devices" message={load.message} onRetry={retry} /> : null}

      {load.state === "ready" ? (
        <div className="ac-rise">
          {devices.length > 0 ? (
            <ul className="ac-rows">
              {devices.map((d) => {
                const Icon = ICONS[d.kind] ?? Laptop;
                const last = formatDay(d.last_used_at);
                return (
                  <li className="ac-row" key={d.id}>
                    <Icon className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
                    <div>
                      <div className="ac-t">
                        {d.label}
                        {d.this_device ? <span className="ac-here">This device</span> : null}
                      </div>
                      <div className="ac-s">{d.this_device ? "Active now" : last ? `Last used ${last}` : null}</div>
                      {rowErr?.id === d.id ? <ErrorText>{rowErr.message}</ErrorText> : null}
                    </div>
                    {d.this_device ? (
                      <span />
                    ) : (
                      <button
                        type="button"
                        className="ac-act ac-act-red"
                        onClick={() => signOutOne(d)}
                        disabled={busyId === d.id || allBusy}
                      >
                        {busyId === d.id ? "Signing out" : "Sign out"}
                        <span className="ac-sr"> {d.label}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : null}

          {others.length === 0 ? (
            <p className="ac-help ac-status">No other device is signed in to your account.</p>
          ) : (
            <div className="ac-after-rows">
              <SubmitButton type="button" variant="quiet" busy={allBusy} busyLabel="Signing them out" onClick={signOutOthers}>
                Sign out every other device
              </SubmitButton>
              {allErr ? (
                <div style={{ marginTop: 8 }}>
                  <ErrorText>{allErr}</ErrorText>
                </div>
              ) : null}
            </div>
          )}
          <div className="ac-status" aria-live="polite">
            {done ? <OkText>{done}</OkText> : null}
          </div>
        </div>
      ) : null}
    </AccountShell>
  );
}

function sortDevices(list: Device[]): Device[] {
  return [...list].sort((a, b) => {
    if (a.this_device !== b.this_device) return a.this_device ? -1 : 1;
    return (b.last_used_at ?? "").localeCompare(a.last_used_at ?? "");
  });
}

function DevicesSkeleton() {
  return (
    <div aria-busy="true">
      <span className="ac-sr">Loading your devices</span>
      <div className="ac-rows">
        {[0, 1, 2].map((i) => (
          <div className="ac-row" key={i}>
            <Skeleton w={22} h={22} />
            <div style={{ display: "grid", gap: 6 }}>
              <Skeleton w="50%" h={14} />
              <Skeleton w="35%" h={12} />
            </div>
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}
