// Deterministic PRNG — the demo must produce identical data on every machine and every reload.
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(rnd: () => number, xs: readonly T[]): T {
  return xs[Math.floor(rnd() * xs.length) % xs.length]
}

export function range(rnd: () => number, min: number, max: number): number {
  return min + rnd() * (max - min)
}

export function intRange(rnd: () => number, min: number, max: number): number {
  return Math.round(range(rnd, min, max))
}
