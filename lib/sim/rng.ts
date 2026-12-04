export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RandomStream {
  next(): number;
  range(min: number, max: number): number;
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
}

function makeStream(fn: () => number): RandomStream {
  return {
    next: fn,
    range: (min, max) => min + fn() * (max - min),
    int: (min, max) => Math.floor(min + fn() * (max - min + 1)),
    chance: (p) => fn() < p,
    pick: <T,>(items: readonly T[]): T => items[Math.floor(fn() * items.length)],
  };
}

/** Named sub-streams keep draws independent: adding a call in one system
 *  never shifts the sequence of another. */
export class Rng {
  private readonly streams = new Map<string, RandomStream>();
  private readonly baseSeed: number;
  private readonly defaultStream: RandomStream;

  constructor(seed: number) {
    this.baseSeed = seed >>> 0;
    this.defaultStream = makeStream(mulberry32(this.baseSeed));
  }

  stream(name: string): RandomStream {
    let s = this.streams.get(name);
    if (!s) {
      s = makeStream(mulberry32(hashString(`${this.baseSeed}:${name}`)));
      this.streams.set(name, s);
    }
    return s;
  }

  next(): number {
    return this.defaultStream.next();
  }

  range(min: number, max: number): number {
    return this.defaultStream.range(min, max);
  }

  int(min: number, max: number): number {
    return this.defaultStream.int(min, max);
  }

  chance(p: number): boolean {
    return this.defaultStream.chance(p);
  }

  pick<T>(items: readonly T[]): T {
    return this.defaultStream.pick(items);
  }

  /** Deterministic noise in [-1, 1] from an entity key and a time bucket. */
  static noise(seed: number, key: string, bucket: number): number {
    let h = seed ^ hashString(key);
    h = Math.imul(h ^ bucket, 2654435761);
    h ^= h >>> 13;
    return ((h >>> 0) / 4294967295) * 2 - 1;
  }
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round(n: number, digits = 0): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}
