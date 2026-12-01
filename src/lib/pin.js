// The parents' PIN is never kept as it was typed: only a salted SHA-256
// hash of it, "<salt>:<hash>" in settings.pinHash. Saves from before kept
// the PIN itself in settings.parentPin; that is turned into the hash once,
// when the app starts (AppContext, MIGRATE_PIN), and checked as it is until
// then. The PIN is not part of a backup file, and loading one keeps this
// device's PIN (AppContext, backupData and IMPORT_SAVE).

const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')

/** SHA-256 of a text, as hex. crypto.subtle where there is one (https,
 *  localhost); a plain implementation elsewhere (the app opened over http
 *  in a home network for testing). */
export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text)
  const subtle = globalThis.crypto?.subtle
  if (subtle) return hex(new Uint8Array(await subtle.digest('SHA-256', data)))
  return hex(sha256Plain(data))
}

export function newSalt() {
  const b = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(b)
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256)
  return hex(b)
}

/** "<salt>:<sha256(salt + pin)>" */
export async function hashPin(pin, salt = newSalt()) {
  return `${salt}:${await sha256Hex(salt + String(pin))}`
}

/** Whether `pin` is the parents' PIN (hash, or the PIN of an old save). */
export async function verifyPin(settings, pin) {
  if (!settings || pin == null) return false
  const stored = settings.pinHash
  if (typeof stored === 'string' && stored.includes(':')) {
    const [salt, want] = stored.split(':')
    return (await sha256Hex(salt + String(pin))) === want
  }
  // an old save, before the hash: the PIN as it was typed
  return typeof settings.parentPin === 'string' && settings.parentPin === String(pin)
}

/** Whether the parents chose their own PIN (else the gate asks a question). */
export const hasOwnPin = settings => !!settings && settings.pinIsDefault === false
  && (typeof settings.pinHash === 'string' || typeof settings.parentPin === 'string')

/** The settings without anything about the PIN (for a backup file). */
export function withoutPin(settings = {}) {
  const { parentPin: _p, pinHash: _h, pinIsDefault: _d, ...rest } = settings
  return rest
}

/** Only what is about the PIN (kept when a backup is loaded). */
export function pinFields(settings = {}) {
  const out = { pinIsDefault: settings.pinIsDefault ?? true }
  if (typeof settings.pinHash === 'string') out.pinHash = settings.pinHash
  if (typeof settings.parentPin === 'string') out.parentPin = settings.parentPin
  return out
}

// ── SHA-256 without crypto.subtle (FIPS 180-4) ─────────────────────────────
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

export function sha256Plain(data) {
  const len = data.length
  const blocks = Math.ceil((len + 9) / 64)
  const m = new Uint8Array(blocks * 64)
  m.set(data)
  m[len] = 0x80
  const bits = len * 8
  const view = new DataView(m.buffer)
  view.setUint32(m.length - 8, Math.floor(bits / 0x100000000))
  view.setUint32(m.length - 4, bits >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))
  for (let b = 0; b < blocks; b++) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(b * 64 + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, bb, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & bb) ^ (a & c) ^ (bb & c)
      const t2 = (S0 + maj) >>> 0
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh
  }
  const out = new Uint8Array(32)
  const ov = new DataView(out.buffer)
  h.forEach((x, i) => ov.setUint32(i * 4, x))
  return out
}
