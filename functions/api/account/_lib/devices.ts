// Turns a browser description into "Android phone, Chrome". No address, no town: the device list never has one.

import type { DeviceRow } from "./types.ts";

export type DeviceKind = "phone" | "tablet" | "computer";

export interface Device {
  id: string;
  kind: DeviceKind;
  label: string;
  last_used_at: string | null;
  this_device: boolean;
}

export function describe(ua: string | null): { kind: DeviceKind; label: string } {
  if (!ua) return { kind: "computer", label: "Unknown device" };
  let kind: DeviceKind = "computer";
  let device = "Computer";
  if (/iPad/.test(ua)) [kind, device] = ["tablet", "iPad"];
  else if (/iPhone|iPod/.test(ua)) [kind, device] = ["phone", "iPhone"];
  else if (/Android/.test(ua)) [kind, device] = /Mobile/.test(ua) ? ["phone", "Android phone"] : ["tablet", "Android tablet"];
  else if (/CrOS/.test(ua)) device = "Chromebook";
  else if (/Macintosh|Mac OS X/.test(ua)) device = "Mac";
  else if (/Windows/.test(ua)) device = "Windows PC";
  else if (/Linux/.test(ua)) device = "Linux computer";
  else if (/Mobile/.test(ua)) [kind, device] = ["phone", "Phone"];

  let browser: string | null = null;
  if (/Edg(e|A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua) && /Version\//.test(ua)) browser = "Safari";

  return { kind, label: browser ? `${device}, ${browser}` : device };
}

export function toDevices(rows: DeviceRow[]): Device[] {
  return rows
    .map((r) => ({ id: r.session_id, ...describe(r.user_agent), last_used_at: r.last_refreshed_at, this_device: r.is_current }))
    .sort((a, b) => Number(b.this_device) - Number(a.this_device) || (b.last_used_at ?? "").localeCompare(a.last_used_at ?? ""));
}
