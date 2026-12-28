import { RADIUS, SCENES, TUNNELS, art, slot, type Patch, type Pt, type Scene, type SceneId } from "./scenes";
import { prefersReducedMotion } from "../hooks";
import { Tour, find, mix, reading, type Stop } from "./tour";

/* The run. One ball follows the page as it scrolls: down the rails, over the gears, through the cabinet, the shop and
   the robot, and into the tray at the end. Its position depends only on the scroll position (with a little weight), so
   it rolls back up when the visitor scrolls up.

   - layout() measures the scenes and joins them with rails and tubes into one path in page pixels.
   - Each path is resampled by "cost" (falling costs its height, rolling sideways a third of its length) and its heights
     are averaged over a window, so a long flat rail does not have to be crossed in a few pixels of scrolling.
   - tick() moves the ball and turns the moving parts. It only runs while something is moving or a scene with idle motion
     is on screen, and it never reads layout.
   - The button plays the run by itself. tour.ts sets its pace: the page rests at each part long enough to read it, and
     the ball rolls on at its own speed. Any touch, key or wheel hands the page back. */

const STEP = 4; // px between samples of a path
const LEVEL = 0.52; // how far down the screen the ball likes to be
const FLAT = 0.35;
const DRAIN = [8.924, 9.772]; // left and right edge of the pipe under the robot's last funnel, in scene units

type Tunnel = { k0: number; k1: number; in: number; out: number };
type Track = { x: Float32Array; y: Float32Array; g: Float32Array; n: number; marks: Partial<Record<SceneId | "steps", number[]>>; tunnels: Tunnel[]; fade?: boolean; lands?: boolean };
type Mark = { id: SceneId | "steps"; i: number; at: number };

function track(points: Pt[], marks: Mark[], tunnels: { a: number; b: number; in: number; out: number }[], win: number, linear?: [number, number]): Track {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = Math.abs(points[i][0] - points[i - 1][0]), dy = Math.abs(points[i][1] - points[i - 1][1]);
    cum.push(cum[i - 1] + Math.max(0.01, linear ? Math.hypot(dx, dy) : dy + dx * FLAT));
  }
  const total = cum[cum.length - 1], n = Math.max(2, Math.ceil(total / STEP) + 1);
  const x = new Float32Array(n), y = new Float32Array(n), g = new Float32Array(n), sum = new Float64Array(n + 1);
  for (let i = 0, j = 1; i < n; i++) {
    const c = (total * i) / (n - 1);
    while (j < cum.length - 1 && cum[j] < c) j++;
    const t = Math.min(1, Math.max(0, (c - cum[j - 1]) / (cum[j] - cum[j - 1])));
    x[i] = points[j - 1][0] + (points[j][0] - points[j - 1][0]) * t;
    y[i] = points[j - 1][1] + (points[j][1] - points[j - 1][1]) * t;
    sum[i + 1] = sum[i] + y[i];
  }
  const w = Math.round(win / STEP);
  for (let i = 0; i < n; i++) {
    if (linear) { g[i] = linear[0] + ((linear[1] - linear[0]) * i) / (n - 1); continue; }
    const h = Math.min(w, i, n - 1 - i);
    g[i] = (sum[i + h + 1] - sum[i - h]) / (2 * h + 1);
    if (i) g[i] = Math.max(g[i], g[i - 1] + 0.001);
  }
  const idx = (p: number) => (cum[Math.max(0, Math.min(cum.length - 1, p))] / total) * (n - 1);
  const m: Track["marks"] = {};
  marks.forEach((k) => { (m[k.id] ??= [])[k.i] = idx(k.at); });
  return { x, y, g, n, marks: m, tunnels: tunnels.map((t) => ({ k0: t.a < 0 ? -1 : idx(t.a), k1: t.b >= points.length ? n : idx(t.b), in: t.in, out: t.out })) };
}

/** The moving parts of one scene, drawn over its picture on a canvas. Frames ease towards their target one at a time. */
class Parts {
  el: HTMLElement; scene: Scene; id: SceneId;
  ctx: CanvasRenderingContext2D | null = null;
  canvas: HTMLCanvasElement | null = null;
  strips: Record<string, { img: HTMLImageElement; p: Patch }> = {};
  now: Record<string, number> = {}; want: Record<string, number> = {}; shown: Record<string, number> = {};
  near = false; ready = false; loading = false;
  constructor(el: HTMLElement, id: SceneId) { this.el = el; this.id = id; this.scene = SCENES[id]; }
  get names() { return Object.keys(this.scene.l.patches); }
  async load(unit: number) {
    if (this.loading || !this.names.length) return;
    this.loading = true;
    // Phones get the small set: sharp enough there, and half the download.
    const big = unit > 50 && unit * (window.devicePixelRatio || 1) > 84, size = big ? this.scene.l : this.scene.s, v = big ? "l" : "s";
    const get = async (name: string) => { const i = new Image(); i.decoding = "async"; i.src = art(name); await i.decode(); return i; };
    try {
      const [base, ...rest] = await Promise.all([get(`${this.id}-${v}`), ...this.names.map((k) => get(`${this.id}-${k}-${v}`))]);
      const c = document.createElement("canvas");
      c.width = size.w; c.height = size.h; c.className = "mod-img"; c.setAttribute("aria-hidden", "true");
      const img = this.el.querySelector<HTMLImageElement>("img.mod-img")!;
      c.style.cssText = img.style.cssText;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(base, 0, 0, size.w, size.h);
      this.names.forEach((k, i) => { this.strips[k] = { img: rest[i], p: size.patches[k] }; });
      this.ctx = ctx; this.canvas = c; this.ready = true;
      this.draw();
      img.after(c);
      img.style.visibility = "hidden";
    } catch { /* the still picture stays */ }
  }
  draw() {
    if (!this.ctx) return;
    for (const k of this.names) {
      const f = Math.round(this.now[k] ?? 0), s = this.strips[k];
      if (!s || this.shown[k] === f) continue;
      this.shown[k] = f;
      // The rim of a cell takes on a little of the cell beside it when the picture is packed, so two pixels stay the still picture's.
      const e = 2, w = s.p.w - 2 * e, h = s.p.h - 2 * e;
      this.ctx.clearRect(s.p.x + e, s.p.y + e, w, h);
      // A part with a cell of its own for the shadow (u) keeps that one still under all its frames.
      for (const i of s.p.u != null ? [s.p.u, f % s.p.n] : [f % s.p.n]) this.ctx.drawImage(s.img, (i % s.p.c) * s.p.w + e, Math.floor(i / s.p.c) * s.p.h + e, w, h, s.p.x + e, s.p.y + e, w, h);
    }
  }
  /** Moves every eased part one step on. True while any is still on its way. */
  ease(dt: number) {
    let busy = false;
    for (const k in this.want) {
      const a = this.now[k] ?? 0, b = this.want[k];
      if (a === b) continue;
      const d = dt * 20;
      this.now[k] = Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d;
      busy = true;
    }
    return busy;
  }
}

export class Run {
  main: HTMLElement; ball: HTMLElement; shade: HTMLElement; links: HTMLElement;
  parts = new Map<SceneId, Parts>();
  tracks: Track[] = [];
  unit = 0; vh = 0; width = 0; maxScroll = 0; a0 = LEVEL;
  cur = 0; on = -1; raf = 0; last = 0; phase = 0; spin = 0;
  still = prefersReducedMotion();
  tour: Tour | null = null; stops: Stop[] = []; held: "" | "button" | "hand" = ""; time = 0; set = 0; slack = 0; giveUp = 0;
  bar: HTMLElement; toggle: HTMLButtonElement; skip: HTMLButtonElement;
  cards: HTMLElement[] = [];
  bell = -1; flags: Record<string, boolean> = {};
  off: (() => void)[] = [];

  constructor(main: HTMLElement) {
    this.main = main;
    const make = (c: string) => { const e = document.createElement("div"); e.className = c; e.setAttribute("aria-hidden", "true"); return e; };
    this.links = make("run-links"); this.shade = make("ball-shade"); this.ball = make("ball");
    this.bar = document.createElement("div");
    this.bar.className = "run-bar"; this.bar.hidden = true;
    this.bar.setAttribute("role", "group"); this.bar.setAttribute("aria-label", "The run");
    const key = (fn: () => void) => { const b = document.createElement("button"); b.type = "button"; b.addEventListener("click", fn); this.bar.append(b); return b; };
    this.toggle = key(() => (this.held ? this.resume() : this.hold("button")));
    this.skip = key(() => this.onward());
    this.skip.textContent = "Next";
    main.append(this.links, this.shade, this.ball);
    // Next to the big button, so it is also the next thing the Tab key finds.
    main.querySelector("[data-mod=m0]")?.append(this.bar);
    main.querySelectorAll<HTMLElement>("[data-mod]").forEach((el) => this.parts.set(el.dataset.mod as SceneId, new Parts(el, el.dataset.mod as SceneId)));
    this.cards = [...main.querySelectorAll<HTMLElement>(".belt-card")];
    this.layout();

    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const p = this.parts.get((e.target as HTMLElement).dataset.mod as SceneId)!;
      p.near = e.isIntersecting;
      e.target.classList.toggle("near", e.isIntersecting);
      if (p.near) p.load(this.unit).then(() => this.wake());
      this.wake();
    }), { rootMargin: "35% 0px" });
    this.parts.forEach((p) => io.observe(p.el));
    this.off.push(() => io.disconnect());

    const wake = () => this.wake();
    window.addEventListener("scroll", wake, { passive: true });
    this.off.push(() => window.removeEventListener("scroll", wake));
    // Measure again when the page's own size changes (fonts, an opened row, a rotated phone), but not when a phone's
    // address bar slides away.
    let t = 0;
    const ro = new ResizeObserver(() => { window.clearTimeout(t); t = window.setTimeout(() => this.layout(), 120); });
    ro.observe(main);
    this.off.push(() => { ro.disconnect(); window.clearTimeout(t); });
    const stop = (e: Event) => { if ((e as KeyboardEvent).key === "Tab") return; if (this.tour && this.held !== "hand" && !this.bar.contains(e.target as Node)) this.hold("hand"); };
    (["wheel", "touchstart", "keydown", "pointerdown"] as const).forEach((n) => { window.addEventListener(n, stop, { passive: true }); this.off.push(() => window.removeEventListener(n, stop)); });
  }

  destroy() { this.off.forEach((f) => f()); cancelAnimationFrame(this.raf); this.finish(); this.bar.remove(); this.links.remove(); this.ball.remove(); this.shade.remove(); }

  /* ---------------------------------------------------------------- measuring */

  layout() {
    const at = this.tracks[0] && this.tour ? mix(this.tracks[0].g, this.tracks[0].n, this.cur) : 0;
    const box = this.main.getBoundingClientRect(), vh = document.documentElement.clientHeight;
    if (box.width !== this.width || Math.abs(vh - this.vh) > 140 || !this.vh) this.vh = vh;
    this.width = box.width;
    this.maxScroll = document.documentElement.scrollHeight - vh;
    const place = (id: SceneId) => { const r = this.parts.get(id)!.el.getBoundingClientRect(); return { x: r.left - box.left, y: r.top - box.top, u: r.width / 10 }; };
    this.unit = place("m0").u;
    const R = RADIUS * this.unit;
    this.main.style.setProperty("--u", `${this.unit.toFixed(3)}px`);
    this.links.replaceChildren();
    this.tracks = [];
    const win = this.vh * 0.2;

    const pts: Pt[] = [], marks: Mark[] = [], tun: { a: number; b: number; in: number; out: number }[] = [];
    const add = (id: SceneId) => {
      const m = SCENES[id], q = place(id), base = pts.length;
      m.path.forEach((p, i) => { marks.push({ id, i, at: pts.length }); pts.push([q.x + p[0] * q.u, q.y + p[1] * q.u]); });
      TUNNELS[id]?.forEach((t) => tun.push({ a: t.a < 0 ? -1 : base + t.a, b: base + t.b, in: q.y + t.in * q.u, out: q.y + t.out * q.u }));
    };
    // 1. From the jar to the robot, in one go.
    (["m0", "m1", "m2", "m3", "m4"] as SceneId[]).forEach((id, i) => {
      if (i) {
        const [xa, ya] = pts[pts.length - 1], q = place(id), xb = q.x + SCENES[id].path[0][0] * q.u, yb = q.y + SCENES[id].path[0][1] * q.u;
        this.join(xa, ya, xb, yb, q.u, pts, i === 1);
      }
      add(id);
    });
    this.tracks.push(track(pts, marks, tun, win));
    // The robot's drain runs on down to the edge of its section.
    const m4 = place("m4"), band = this.parts.get("m4")!.el.closest(".band");
    if (band) {
      const y = m4.y + 13.2 * m4.u, d = document.createElement("i");
      d.className = "drain";
      d.style.cssText = `left:${(m4.x + DRAIN[0] * m4.u).toFixed(2)}px;top:${y.toFixed(1)}px;width:${((DRAIN[1] - DRAIN[0]) * m4.u).toFixed(2)}px;height:${Math.max(0, band.getBoundingClientRect().bottom - box.top - y).toFixed(1)}px;--u:${m4.u.toFixed(3)}px`;
      this.links.append(d);
    }

    // 2. Down the four steps of a project: a hop from each to the next.
    const steps = [...this.main.querySelectorAll<HTMLElement>("[data-step]")];
    if (steps.length) {
      const list = steps[0].parentElement!.getBoundingClientRect(), u = this.unit;
      const tops = steps.map((s): Pt => { const r = s.getBoundingClientRect(); return [r.left - box.left + Number(s.dataset.cx) * r.width, r.top - box.top + Number(s.dataset.cy) * r.height]; });
      const p: Pt[] = [[tops[0][0], tops[0][1] - u * 3.4]], mk: Mark[] = [];
      tops.forEach((b, i) => {
        if (i) {
          const a = tops[i - 1], side = Math.abs(b[0] - a[0]) < u, up = side ? u * 0.9 : u * 1.7, out = side ? u * 1.05 : 0;
          for (let k = 1; k < 16; k++) { const t = k / 16; p.push([a[0] + (b[0] - a[0]) * t + out * Math.sin(Math.PI * t), a[1] + (b[1] - a[1]) * t * t - up * 4 * t * (1 - t) * (1 - t * 0.35)]); }
        }
        mk.push({ id: "steps", i, at: p.length });
        p.push(b);
      });
      const top = list.top - box.top, tall = list.height;
      const t = track(p, mk, [], win, [top - this.vh * 0.08, top + tall * 0.82]);
      t.fade = true;
      this.tracks.push(t);
    }

    // 3. Out of the last spout and into the tray, on top of everything built so far.
    if (this.parts.has("m5")) {
      const n = Number(this.main.querySelector<HTMLElement>(".tray-balls")?.dataset.n ?? 0), q = place("m5"), m = SCENES.m5, p: Pt[] = m.path.map(([x, y]): Pt => [q.x + x * q.u, q.y + y * q.u]);
      const land = slot(n), end: Pt = [q.x + land[0] * q.u, q.y + land[1] * q.u];
      const a = p[p.length - 2];
      p.pop();
      for (let k = 1; k <= 10; k++) { const t = k / 10; p.push([a[0] + (end[0] - a[0]) * t, a[1] + (end[1] - a[1]) * t * t]); }
      const t = track(p, m.path.map((_, i) => ({ id: "m5" as SceneId, i, at: Math.min(i, p.length - 1) })), TUNNELS.m5!.map((z) => ({ a: z.a, b: z.b, in: q.y + z.in * q.u, out: q.y + z.out * q.u })), win * 0.6);
      // The page may end before the ball would land, so the last stretch is fitted to the scrolling that is left.
      const reach = this.maxScroll + LEVEL * this.vh - 30, from = t.g[0], to = t.g[t.n - 1];
      if (to > reach && reach > from) for (let i = 0; i < t.n; i++) t.g[i] = from + ((t.g[i] - from) * (reach - from)) / (to - from);
      t.lands = true;
      this.tracks.push(t);
    }

    const first = this.tracks[0];
    const m1 = first.marks.m0![1];
    this.a0 = Math.min(1.05, first.g[Math.round(m1)] / this.vh);
    this.ball.style.width = this.ball.style.height = `${(R * 2.24).toFixed(2)}px`;
    this.shade.style.width = this.shade.style.height = `${(R * 2.5).toFixed(2)}px`;
    this.on = -1;
    // The page changed under a run: go on from the same place with a new timetable.
    if (this.tour && this.held !== "hand") { this.cur = find(first.g, first.n, at); this.plan(); }
    this.wake();
  }

  /** A tube down from (xa,ya) and, when the next scene is across the page, a rail over to (xb,yb). */
  join(xa: number, ya: number, xb: number, yb: number, u: number, pts: Pt[], open: boolean) {
    const dx = xb - xa, flat = Math.abs(dx) < u * 0.8;
    const dy = flat ? 0 : Math.max(u * 0.35, Math.min(u * 1.5, Math.abs(dx) * 0.085));
    const railY = yb - u * 0.35 - dy;
    const from = ya + (open ? 0 : u * 0.55), to = flat ? yb - u * 0.55 : railY - u * 0.75;
    if (to - from > u * 1.1) this.tube(xa, from, to, u, open);
    if (!flat) {
      pts.push([xa, railY]);
      const s = Math.sign(dx), a: Pt = [xa - s * u * 0.45, railY - s * 0 - (dy * 0.45 * u) / Math.abs(dx)], b: Pt = [xb - s * u * 0.62, yb - u * 0.35 - (dy * 0.62 * u) / Math.abs(dx)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = document.createElement("i");
      r.className = "rail";
      r.style.cssText = `left:${a[0].toFixed(1)}px;top:${a[1].toFixed(1)}px;width:${L.toFixed(1)}px;--u:${u.toFixed(3)}px;transform:rotate(${((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI).toFixed(3)}deg)${s < 0 ? " scaleY(-1)" : ""}`;
      // A rail that runs to the left is laid from its low end, so its brackets still point down.
      if (s < 0) { r.style.left = `${b[0].toFixed(1)}px`; r.style.top = `${b[1].toFixed(1)}px`; r.style.transform = `rotate(${((Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI).toFixed(3)}deg)`; }
      this.links.append(r);
      pts.push([xb, yb - u * 0.35]);
    }
  }

  tube(x: number, y0: number, y1: number, u: number, open: boolean) {
    const t = document.createElement("i");
    t.className = `tube${open ? " open" : ""}`;
    t.style.cssText = `left:${x.toFixed(1)}px;top:${y0.toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px;--u:${u.toFixed(3)}px`;
    const L = y1 - y0, n = Math.max(1, Math.round(L / (u * 4.2)));
    for (let i = open ? 1 : 0; i <= n; i++) { const r = document.createElement("b"); r.style.top = `${((L * i) / n).toFixed(1)}px`; t.append(r); }
    this.links.append(t);
  }

  /* ---------------------------------------------------------------- moving */

  wake() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }

  focus() {
    const s = window.scrollY, k = Math.min(1, Math.max(0, s / (this.vh * 0.7)));
    return s + this.vh * (this.a0 + (LEVEL - this.a0) * k * (2 - k));
  }

  tick = (t: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (t - this.last) / 1000));
    this.last = t;
    let busy = false, lead = -1;
    if (this.tour && this.held !== "hand") {
      // Somebody else moved the page (a dragged scroll bar, a link): it is theirs.
      if (Math.abs(window.scrollY - this.set) > 60) this.hold("hand");
      else {
        if (!this.held) { this.time += dt; busy = true; }
        const m = this.tour.at(this.time);
        lead = m.i;
        if (Math.abs(m.scroll - this.set) > 0.3) { this.set = m.scroll; window.scrollTo({ top: m.scroll, behavior: "instant" as ScrollBehavior }); }
        if (this.time >= this.tour.length) { this.finish(); lead = -1; }
      }
    }
    // Back under the visitor's hand, the ball drifts to its usual place on the screen instead of jumping there.
    if (this.slack) { this.slack *= Math.exp(-dt * 2.4); if (Math.abs(this.slack) < 1) this.slack = 0; busy = true; }
    const f = this.focus() + this.slack;

    // Which stretch of the run is on screen.
    let on = lead >= 0 ? 0 : -1;
    for (let i = 0; on < 0 && i < this.tracks.length; i++) {
      const g = this.tracks[i].g, n = this.tracks[i].n;
      if (f >= (i ? g[0] : -1e9) && f <= g[n - 1] + (i === this.tracks.length - 1 ? 1e9 : this.vh * 0.25)) { on = i; break; }
    }
    const tr = this.tracks[on];
    if (on !== this.on) { this.ball.style.opacity = this.shade.style.opacity = tr ? "1" : "0"; if (tr && lead < 0) this.cur = find(tr.g, tr.n, f); this.on = on; }
    if (tr) {
      const want = lead >= 0 ? lead : find(tr.g, tr.n, f), d = want - this.cur;
      if (Math.abs(d) > 0.05) { this.cur += this.still ? d : d * (1 - Math.exp(-dt * 9)); busy = true; } else this.cur = want;
      this.paint(tr);
    }

    if (on === 0) this.triggers(tr);
    this.parts.forEach((p) => {
      if (!p.ready || !p.near) return;
      if (p.id === "m2") {
        if (!this.still) { this.spin += dt * 3.2; busy = true; }
        const turn = this.spin + (on === 0 ? this.cur * 0.05 : 0);
        p.now.gears = ((Math.floor(turn) % 12) + 12) % 12;
        this.belt(turn);
      }
      if (p.ease(dt)) busy = true;
      p.draw();
    });
    this.raf = busy ? requestAnimationFrame(this.tick) : 0;
  };

  paint(tr: Track) {
    const i = Math.floor(this.cur), k = this.cur - i, j = Math.min(tr.n - 1, i + 1);
    const x = tr.x[i] + (tr.x[j] - tr.x[i]) * k, y = tr.y[i] + (tr.y[j] - tr.y[i]) * k, u = this.unit, R = RADIUS * u, d = R * 2.24;
    this.ball.style.transform = `translate3d(${(x - d / 2).toFixed(2)}px,${(y - d / 2).toFixed(2)}px,0)`;
    this.shade.style.transform = `translate3d(${(x + 0.6 * u - R * 1.25).toFixed(2)}px,${(y + 0.62 * u - R * 1.25).toFixed(2)}px,0)`;
    let clip = "", dark = 1;
    for (const q of tr.tunnels) {
      if (this.cur < q.k0 || this.cur > q.k1) continue;
      const low = Math.max(0, y + d / 2 - q.in), high = Math.max(0, q.out - (y - d / 2));
      if (low <= 0 || high <= 0) continue;
      clip = low < high ? `inset(-20% -20% ${low.toFixed(1)}px -20%)` : `inset(${high.toFixed(1)}px -20% -20% -20%)`;
      dark = 1 - Math.min(1, Math.min(low, high) / R);
    }
    if (tr.fade) dark = Math.min(1, this.cur / 14);
    if (tr.lands) dark *= Math.min(1, Math.max(0, (tr.n - 1 - this.cur) / 30));
    this.ball.style.clipPath = clip;
    this.ball.style.opacity = tr.fade ? dark.toFixed(2) : "1";
    this.shade.style.opacity = dark.toFixed(2);
  }

  /** What each scene does as the ball reaches it. */
  triggers(tr: Track) {
    const c = this.cur, m = tr.marks, set = (id: SceneId, k: string, v: number) => { const p = this.parts.get(id); if (p) p.want[k] = v; };
    const inside = (id: SceneId, a: number, b: number, f: number) => { const q = m[id]!; return c > q[a] + (q[b] - q[a]) * f; };
    // Three drawers open one after the other: three frames each.
    set("m1", "drawers", inside("m1", 4, 5, 0.62) ? 9 : inside("m1", 4, 5, 0.34) ? 6 : inside("m1", 4, 5, 0.08) ? 3 : 0);
    const n2 = SCENES.m2.path.length, hit = c > m.m2![n2 - 4];
    if (hit !== this.flags.bell) { this.flags.bell = hit; if (this.bell >= 0 || hit) this.ring(); }
    set("m3", "shutter", inside("m3", 3, 4, 0.5) ? 5 : 0);
    const up = inside("m4", 3, 4, 0.6), happy = inside("m4", 5, 6, 0);
    if (up !== this.flags.up || happy !== this.flags.happy) {
      this.flags.up = up; this.flags.happy = happy;
      const el = this.parts.get("m4")?.el;
      el?.classList.toggle("awake", up); el?.classList.toggle("happy", happy);
      set("m4", "arm", up ? 5 : 0);
    }
    this.parts.get("m3")?.el.classList.toggle("open", inside("m3", 3, 4, 0.5));
  }

  ring() {
    const p = this.parts.get("m2");
    if (!p) return;
    window.clearInterval(this.bell);
    let i = 0;
    const seq = [1, 2, 3, 4, 1, 2, 3, 4, 0];
    this.bell = window.setInterval(() => { p.now.bell = seq[i++] ?? 0; this.wake(); if (i >= seq.length) { window.clearInterval(this.bell); } }, 62);
  }

  /** Message cards ride the belt, driven by the gears; each gets its tick half-way along. */
  belt(turn: number) {
    const b = SCENES.m2.belt!, u = this.unit, n = this.cards.length;
    this.cards.forEach((el, i) => {
      const t = (((turn * 0.0125 + i / n) % 1) + 1) % 1, x = (b[0][0] + (b[1][0] - b[0][0]) * t) * u;
      const s = Math.min(1, Math.min(t, 1 - t) * 14);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${(b[0][1] * u).toFixed(1)}px,0) scale(${s.toFixed(2)})`;
      el.classList.toggle("done", t > 0.52);
    });
  }

  /* ---------------------------------------------------------------- the big button */

  press() {
    const p = this.parts.get("m0");
    if (p) { p.want.btn = 3; window.setTimeout(() => { p.want.btn = 0; this.wake(); }, 190); }
    this.wake();
    if (this.still) { document.getElementById("services")?.scrollIntoView(); return; }
    window.setTimeout(() => this.play(), 260);
  }

  /** Runs the whole machine: the page glides from part to part and rests at each while the ball rolls on. */
  play() {
    const q = new URLSearchParams(location.search).get("pace");
    if (q) this.log(q);
    if (!q || q === "old") return this.playOld();
    if (!document.getElementById("s-iot")) return;
    this.finish();
    this.slack = 0;
    this.plan(0);
    this.show();
  }

  /* TRIAL: the pace before, kept until the new one has been watched on the live site. */
  playOld() {
    const from = window.scrollY, to = Math.min(this.maxScroll, document.getElementById("s-iot")!.getBoundingClientRect().bottom + from - this.vh * 0.92);
    if (to - from < 60) return;
    const T = ((to - from) / (this.vh * 0.62)) * 1000, t0 = performance.now();
    let id = 0;
    const off = () => { cancelAnimationFrame(id); document.documentElement.classList.remove("auto"); ["wheel", "touchstart", "keydown", "pointerdown"].forEach((n) => window.removeEventListener(n, off)); };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((n) => window.addEventListener(n, off, { passive: true }));
    document.documentElement.classList.add("auto");
    const go = (t: number) => {
      const k = Math.min(1, (t - t0) / T), ramp = 0.06;
      const e = k < ramp ? (k * k) / (2 * ramp * (1 - ramp)) : k > 1 - ramp ? 1 - ((1 - k) * (1 - k)) / (2 * ramp * (1 - ramp)) : (k - ramp / 2) / (1 - ramp);
      window.scrollTo({ top: from + (to - from) * e, behavior: "instant" as ScrollBehavior });
      if (k < 1) id = requestAnimationFrame(go); else off();
    };
    id = requestAnimationFrame(go);
  }
  log(q: string) {
    const out = document.getElementById("pace-log") ?? document.createElement("p"), t0 = performance.now(), rows: string[] = [], seen: Record<string, number> = {};
    out.id = "pace-log"; document.body.append(out);
    let last = t0, frames = 0, slow = 0, worst = 0, next = 0, fast = 0, py = window.scrollY, idle = 0;
    const go = (t: number) => {
      const d = t - last; last = t; frames++; if (d > 34) slow++; worst = Math.max(worst, d);
      const y = window.scrollY; if (d > 0 && d < 100) fast = Math.max(fast, ((y - py) / d) * 1000); idle = Math.abs(y - py) < 0.2 ? idle + d : 0; py = y;
      this.main.querySelectorAll("#services .txt").forEach((e, i) => { const a = e.firstElementChild!.getBoundingClientRect().top, b = e.lastElementChild!.getBoundingClientRect().bottom; if (a > 60 && b < this.vh) seen[i] = (seen[i] ?? 0) + d; });
      if (t - t0 > next) { next += 1000; rows.push(`${Math.round((t - t0) / 1000)}:${Math.round(y)}/${((this.ball.getBoundingClientRect().top + this.unit * 0.4) / this.vh).toFixed(2)}`); }
      if (document.documentElement.classList.contains("auto") || t - t0 < 1000) requestAnimationFrame(go);
      else out.textContent = `PACE ${q} vh=${this.vh} w=${this.width} took=${((t - t0) / 1000).toFixed(1)}s frames=${frames} slow=${slow} worst=${Math.round(worst)}ms top=${Math.round(fast)}px/s textSeen=${Object.values(seen).map((v) => (v / 1000).toFixed(1)).join(",")}s stops=${this.stops.map((p) => `${Math.round(p.from)}+${p.hold.toFixed(1)}`).join(",")} ${rows.join(" ")}`;
    };
    requestAnimationFrame(go);
  }

  /** Where the page rests: at each machine and at the words about it, which on a wide screen is one place. */
  measure() {
    const y = window.scrollY, vh = this.vh, top = (document.querySelector(".top")?.getBoundingClientRect().bottom ?? 0) + 12, foot = 84, room = vh - top - foot;
    const rest = (a: number, b: number, hold: number): Stop => {
      // What fits is put in the middle; what does not is read from its top to its bottom.
      const fits = b - a <= room, mid = (a + b) / 2 - top - room / 2, clamp = (v: number) => Math.max(0, Math.min(this.maxScroll, v));
      return { from: clamp(y + (fits ? mid : a - top)), to: clamp(y + (fits ? mid : b - top - room)), hold };
    };
    const count = (e: Element | null) => e?.textContent?.trim().split(/\s+/).length ?? 0;
    this.stops = [];
    this.main.querySelectorAll<HTMLElement>("#services .band").forEach((band) => {
      const mod = band.querySelector(".mod")!.getBoundingClientRect(), txt = band.querySelector(".txt")!, used = txt.querySelector(".used");
      const a = txt.firstElementChild!.getBoundingClientRect().top, b = txt.lastElementChild!.getBoundingClientRect().bottom;
      if (a > mod.bottom - 20) this.stops.push(rest(mod.top, mod.bottom, 2.6));
      this.stops.push(rest(a, b, reading(count(txt) - count(used), count(used))));
    });
  }

  /** A timetable from where the page and the ball are now, starting with the stop `first` (or the nearest one still ahead). */
  plan(first = -1, skip = false, moving = false) {
    const tr = this.tracks[0], last = document.getElementById("s-iot")!, y = window.scrollY, now = this.tour?.next(this.time);
    this.measure();
    let stops = this.stops;
    if (first < 0) {
      first = stops.findIndex((p) => p.to > y - this.vh * 0.12);
      if (first < 0) first = stops.length;
      // A rest that was cut short only gets the time it had left.
      if (skip) first = now ? now.stop + (this.time < this.tour!.wait ? 0 : 1) : stops.length;
      else if (now?.there && now.stop === first) { stops = stops.map((p, i) => (i === first ? { ...p, hold: Math.max(1.5, now.left) } : p)); }
    }
    const end = Math.min(this.maxScroll, last.getBoundingClientRect().bottom + y - this.vh * 0.92);
    this.tour = new Tour(tr, this.unit, this.vh, stops, first, end, y, this.cur, moving ? this.tour?.speed(this.time) : undefined);
    this.time = 0; this.set = y;
  }

  hold(by: "button" | "hand") {
    if (!this.tour) return;
    window.clearTimeout(this.giveUp);
    if (by === "hand") {
      const tr = this.tracks[0];
      this.slack = mix(tr.g, tr.n, this.cur) - this.focus();
      // The offer to go on stays for a while, then gets out of the way.
      const leave = () => { if (this.bar.contains(document.activeElement)) this.giveUp = window.setTimeout(leave, 4000); else this.finish(); };
      this.giveUp = window.setTimeout(leave, 9000);
    }
    this.held = by;
    this.show();
    this.wake();
  }
  resume() {
    if (!this.tour) return;
    window.clearTimeout(this.giveUp);
    if (this.held === "hand") {
      if (this.on > 0 || this.on < 0) { this.finish(); return; }
      this.slack = 0;
      this.plan();
    }
    this.held = "";
    this.show();
    this.wake();
  }
  /** Straight on to the next stop. */
  onward() {
    if (!this.tour) return;
    const by = this.held;
    window.clearTimeout(this.giveUp);
    this.slack = 0; this.held = "";
    if (by === "hand" && this.on !== 0) { this.finish(); return; }
    // After a pause by hand the page may be anywhere, so "next" is then simply the nearest stop ahead.
    this.plan(-1, by !== "hand", !by);
    this.show();
    this.wake();
  }
  show() {
    this.bar.hidden = !this.tour;
    this.toggle.textContent = this.held ? "Continue" : "Pause";
    this.toggle.className = this.held ? "go" : "";
    document.documentElement.classList.toggle("auto", !!this.tour && !this.held);
  }
  finish() {
    window.clearTimeout(this.giveUp);
    if (this.tour && this.held !== "hand") { const tr = this.tracks[0]; if (tr) this.slack = mix(tr.g, tr.n, this.cur) - this.focus(); }
    this.tour = null; this.held = ""; this.time = 0;
    this.show();
  }
}
