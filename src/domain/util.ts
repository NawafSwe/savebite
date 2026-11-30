export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export function uid(prefix = ''): string {
  const r = Math.random().toString(36).slice(2, 8);
  const t = Date.now().toString(36).slice(-4);
  return `${prefix}${t}${r}`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function ms(iso: string): number {
  return new Date(iso).getTime();
}

/** Same calendar day as `base`, at hh:mm local time. */
export function atTime(base: Date, hh: number, mm = 0): Date {
  const d = new Date(base);
  d.setHours(hh, mm, 0, 0);
  return d;
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function sameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function randomCode(existing: Set<string>, rnd: () => number = Math.random): string {
  for (let i = 0; i < 50; i++) {
    const c = String(Math.floor(1000 + rnd() * 9000));
    if (!existing.has(c)) return c;
  }
  return String(Math.floor(1000 + rnd() * 9000));
}

/** Deterministic PRNG for seed data. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
