// Web Crypto helpers. No dependency: crypto.subtle only.

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacRaw(secret: string, message: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return crypto.subtle.sign("HMAC", key, enc.encode(message));
}

/** HMAC-SHA256 as 64 lower-case hex characters, the only shape identity.note_attempt accepts. */
export async function hmacHex(secret: string, message: string): Promise<string> {
  return toHex(await hmacRaw(secret, message));
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** The attempt key for an address alone: HMAC of the lower-cased, trimmed email. */
export function emailKey(pepper: string, email: string): Promise<string> {
  return hmacHex(pepper, normaliseEmail(email));
}

/** The attempt key for an address together with the caller's network (sign_in_net). */
export function emailNetworkKey(pepper: string, email: string, network: string): Promise<string> {
  return hmacHex(pepper, `${normaliseEmail(email)}\n${network}`);
}

export async function sha1HexUpper(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-1", enc.encode(value))).toUpperCase();
}

/** Signs a compact HS256 JWT. Used by workerRpc() only. */
export async function signHs256(secret: string, claims: Record<string, unknown>): Promise<string> {
  const header = base64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = base64url(enc.encode(JSON.stringify(claims)));
  const sig = new Uint8Array(await hmacRaw(secret, `${header}.${body}`));
  return `${header}.${body}.${base64url(sig)}`;
}

/**
 * Reads the `exp` claim of a token WITHOUT checking its signature. Used only to decide whether to refresh
 * before a call; the sign-in service and the database check every token themselves.
 */
export function unverifiedExp(token: string): number | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.exp === "number" ? json.exp : null;
  } catch (err) {
    // Not a JWT we can read: treat as unknown expiry, so the caller refreshes. Not a failure worth a report:
    // a demo token or a damaged cookie lands here, and the service decides.
    void err;
    return null;
  }
}
