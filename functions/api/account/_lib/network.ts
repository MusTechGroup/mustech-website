// What "network" means for the sign_in_net limit: one IPv4 address, or one IPv6 /64.
// The result is only ever HMAC'd (emailNetworkKey). It is never logged, reported, or stored in clear.

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function ipv4(value: string): string | null {
  const m = IPV4.exec(value);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  return parts.every((p) => p >= 0 && p <= 255) ? `v4:${parts.join(".")}` : null;
}

/** Expands an IPv6 address to eight hextets, or null when it is not one. */
function expandIpv6(value: string): string[] | null {
  let v = value.toLowerCase();
  const zone = v.indexOf("%");
  if (zone >= 0) v = v.slice(0, zone);
  if (!/^[0-9a-f:.]+$/.test(v) || !v.includes(":")) return null;
  // A dotted IPv4 tail (::ffff:1.2.3.4) becomes two hextets.
  const lastColon = v.lastIndexOf(":");
  const tail = v.slice(lastColon + 1);
  if (tail.includes(".")) {
    const four = ipv4(tail);
    if (!four) return null;
    const n = four.slice(3).split(".").map(Number);
    v = `${v.slice(0, lastColon + 1)}${((n[0] << 8) | n[1]).toString(16)}:${((n[2] << 8) | n[3]).toString(16)}`;
  }
  const halves = v.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 1) return null;
  const all = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...rest];
  if (all.length !== 8 || !all.every((h) => /^[0-9a-f]{1,4}$/.test(h))) return null;
  return all.map((h) => h.padStart(4, "0"));
}

/**
 * The caller's network from CF-Connecting-IP, or null when the header is missing or malformed.
 * IPv4-mapped IPv6 (::ffff:a.b.c.d) counts as the IPv4 address.
 */
export function networkOf(header: string | null): string | null {
  if (!header) return null;
  const value = header.trim();
  const four = ipv4(value);
  if (four) return four;
  const six = expandIpv6(value);
  if (!six) return null;
  if (six.slice(0, 5).every((h) => h === "0000") && six[5] === "ffff") {
    const a = parseInt(six[6], 16);
    const b = parseInt(six[7], 16);
    return `v4:${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`;
  }
  return `v6:${six.slice(0, 4).join(":")}::/64`;
}
