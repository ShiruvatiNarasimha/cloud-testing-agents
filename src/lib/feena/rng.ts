/* Deterministic randomness. Every run is a pure function of its seed, so a
   run replays identically after a reload or on another tab. */

export function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: string | number) {
  let a = typeof seed === "number" ? seed >>> 0 : hash(seed);
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]) => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
    shuffle: <T,>(arr: readonly T[]) => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

const ALPHA = "abcdefghijkmnpqrstuvwxyz23456789";

/* Short, URL-safe id. Uses crypto when available (ids are created in event
   handlers, never during render). */
export function uid(prefix = "", len = 10) {
  const bytes = new Uint8Array(len);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
  let s = "";
  for (const b of bytes) s += ALPHA[b % ALPHA.length];
  return prefix ? `${prefix}_${s}` : s;
}

export function seededId(seed: string, prefix = "", len = 10) {
  const r = rng(seed);
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHA[Math.floor(r.next() * ALPHA.length)];
  return prefix ? `${prefix}_${s}` : s;
}
