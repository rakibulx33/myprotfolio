/* The pace of the run after the button is pressed.

   The page and the ball each get their own timetable. The page glides from stop to stop and rests at each one for as
   long as its words take to read; the ball keeps rolling meanwhile, slowly on the rails and faster where it falls, and
   is never more than a glance away from the words. Everything here is plain arithmetic: engine.ts measures the page,
   asks for a plan, and reads one position from it per frame. */

export const PACE = 0.54; // fastest the page may glide, in screens a second
const HIGH = 0.27, LOW = 0.74; // where on the screen the ball is when a rest begins and ends
const ROLL = 2.3, FALL = 4.6; // how fast the ball goes on the flat and straight down, in scene units a second

export type Stop = { from: number; to: number; hold: number }; // scroll positions at the start and end of a rest, and its length in seconds
export type Path = { x: ArrayLike<number>; y: ArrayLike<number>; g: ArrayLike<number>; n: number };
export type Moment = { scroll: number; i: number };

/** The sample of a rising list that holds `f`, as a fraction between samples. */
export function find(g: ArrayLike<number>, n: number, f: number) {
  let a = 0, b = n - 1;
  if (f <= g[0]) return 0;
  if (f >= g[b]) return b;
  while (b - a > 1) { const m = (a + b) >> 1; if (g[m] <= f) a = m; else b = m; }
  return a + (f - g[a]) / (g[b] - g[a]);
}
export const mix = (g: ArrayLike<number>, n: number, i: number) => {
  const a = Math.max(0, Math.min(n - 1, Math.floor(i))), b = Math.min(n - 1, a + 1);
  return g[a] + (g[b] - g[a]) * (i - a);
};

/** Seconds since the start for every sample of a path, for a ball that gathers and loses speed gradually. */
export function rhythm({ x, y, n }: Path, unit: number) {
  const slow = new Float64Array(n), sum = new Float64Array(n + 1), len = new Float64Array(n), out = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const dx = Math.abs(x[i] - x[i - 1]), dy = Math.max(0, y[i] - y[i - 1]), d = Math.hypot(dx, dy);
    len[i] = d;
    slow[i] = 1 / (unit * (ROLL + (FALL - ROLL) * (d ? dy / d : 0)));
  }
  slow[0] = slow[1];
  for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + slow[i];
  const w = Math.max(1, Math.round((unit * 1.1) / 4));
  for (let i = 1; i < n; i++) {
    const a = Math.max(0, i - w), b = Math.min(n - 1, i + w);
    out[i] = out[i - 1] + Math.max(1e-5, len[i] * ((sum[b + 1] - sum[a]) / (b - a + 1)));
  }
  return out;
}

/** How long a rest should be for this many words, at an easy reading speed. */
export const reading = (words: number, skimmed = 0) => 0.6 + (words + skimmed / 2) / 3.4;

const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
const carry = (k: number) => k - k * k * k * (6 - k * (8 - 3 * k)); // what a speed at the start still adds on the way

export class Tour {
  length = 0;
  wait = 0; // seconds before the page first moves
  rests: { stop: number; t0: number; t1: number }[] = [];
  private moves: { t0: number; t1: number; a: number; b: number; v: number }[] = [];
  private kt: number[] = []; private kc: number[] = []; private km: number[] = [];
  private path: Path; private clock: Float64Array;

  /** From where the page (`scroll`) and the ball (`i`) are now, through `stops`, to `end`. `speed` is what they are doing already. */
  constructor(path: Path, unit: number, vh: number, stops: Stop[], first: number, end: number, scroll: number, i: number, speed = { page: 0, ball: 0 }) {
    this.path = path;
    const clock = (this.clock = rhythm(path, unit)), n = path.n;
    const when = (height: number) => mix(clock, n, find(path.g, n, height));
    let t = 0, s = scroll, c = mix(clock, n, i);
    const knot = (at: number, to: number) => { c = Math.max(c, to); this.kt.push(at); this.kc.push(c); };
    const move = (secs: number, to: number) => { this.moves.push({ t0: t, t1: t + secs, a: s, b: to, v: t ? 0 : speed.page }); t += secs; s = to; };
    const glide = (to: number) => Math.max(1.1, (Math.abs(to - s) * 1.875) / (PACE * vh));
    knot(0, c);
    // From the top, the ball sets off first and the page waits until it is well on its way.
    const lead = when(s + vh * (LOW - 0.12)) - c;
    if (!first && stops.length && lead > 0.5 && s < vh * 0.3) { this.wait = Math.min(5, lead * 1.1); move(this.wait, s); knot(t, c + lead); }
    for (let k = first; k < stops.length; k++) {
      const p = stops[k];
      const far = Math.abs(p.from - s) > vh * 0.5, half = glide(p.from) / 2, mid = (p.from + s) / 2;
      if (far) knot(t + half, when(mid + vh * 0.5)); // keeps the ball in sight on a long glide
      move(half * 2, p.from);
      knot(t, when(p.from + vh * HIGH));
      this.rests.push({ stop: k, t0: t, t1: t + p.hold });
      move(p.hold, p.to);
      knot(t, when(p.to + vh * LOW));
    }
    const over = clock[n - 1] - c;
    if (end > s + 4 || over > 0.3) { move(Math.max(end > s + 4 ? glide(end) : 0, Math.min(3, over)), Math.max(s, end)); knot(t, clock[n - 1]); }
    if (!this.moves.length) { move(0.1, s); knot(t, c); }
    this.length = t;
    // Slopes for a curve that never turns back and has no corners (Fritsch and Carlson).
    const m = this.kt.length, d = (j: number) => (this.kc[j + 1] - this.kc[j]) / (this.kt[j + 1] - this.kt[j]);
    for (let j = 0; j < m; j++) {
      if (!j) { this.km.push(Math.min(speed.ball, 3 * d(0))); continue; }
      if (j === m - 1) { this.km.push(0); continue; }
      const a = d(j - 1), b = d(j), ha = this.kt[j] - this.kt[j - 1], hb = this.kt[j + 1] - this.kt[j];
      this.km.push(a > 0 && b > 0 ? (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b) : 0);
    }
  }

  /** How fast the page and the ball are going, to carry over into a new timetable. */
  speed(t: number) {
    const e = 0.02, a = this.at(Math.max(0, t - e)), b = this.at(t), n = this.path.n;
    return { page: (b.scroll - a.scroll) / e, ball: Math.max(0, mix(this.clock, n, b.i) - mix(this.clock, n, a.i)) / e };
  }

  at(t: number): Moment {
    const v = this.moves.find((q) => t < q.t1) ?? this.moves[this.moves.length - 1], secs = v.t1 - v.t0;
    const k = Math.min(1, Math.max(0, (t - v.t0) / secs));
    let j = 0;
    while (j < this.kt.length - 2 && t >= this.kt[j + 1]) j++;
    const h = this.kt[j + 1] - this.kt[j], u = Math.min(1, Math.max(0, (t - this.kt[j]) / h)), u2 = u * u, u3 = u2 * u;
    const c = (2 * u3 - 3 * u2 + 1) * this.kc[j] + (u3 - 2 * u2 + u) * h * this.km[j] + (3 * u2 - 2 * u3) * this.kc[j + 1] + (u3 - u2) * h * this.km[j + 1];
    return { scroll: v.a + (v.b - v.a) * ease(k) + v.v * secs * carry(k), i: find(this.clock, this.path.n, c) };
  }

  /** The rest the page is at, or the next one: its number and how much of it is left. */
  next(t: number) {
    const r = this.rests.find((q) => t < q.t1);
    return r ? { stop: r.stop, left: r.t1 - Math.max(t, r.t0), there: t >= r.t0 } : null;
  }
}
