// Content is encrypted at build time (AES-GCM); the key is derived in the browser from the passphrase in the URL.
const te = new TextEncoder();
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function deriveKey(pass, meta) {
  const base = await crypto.subtle.importKey("raw", te.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64d(meta.salt), iterations: meta.iterations, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
}

export async function decryptBuf(key, buf) { // layout: 12-byte IV, then ciphertext + tag
  const u = new Uint8Array(buf);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, key, u.slice(12));
}

export async function fetchDecrypt(key, url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return decryptBuf(key, await r.arrayBuffer());
}
