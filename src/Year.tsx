import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { featuredProjects, moreProjects } from "./data";
import gh from "./github.json";
import { prefersReducedMotion, useInView } from "./hooks";
import { art } from "./run/scenes";

/* A year of GitHub contributions as balls in 53 columns, one for each week. src/github.json is fetched from GitHub before
   every build and refreshed every hour by the deploy workflow, so the page never waits on a third-party API. */

type Data = { total: number; days: { date: string; count: number }[]; breakdown: { private: number } | null; publicRepos: number | null };
const DATA = gh as unknown as Data;
const PER = 10; // contributions in one ball
const n = (v: number) => v.toLocaleString("en-US");
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default function Year() {
  const weeks = useMemo(() => {
    const w: { from: string; sum: number }[] = [];
    for (let i = 0; i < DATA.days.length; i += 7) w.push({ from: DATA.days[i].date, sum: DATA.days.slice(i, i + 7).reduce((a, d) => a + d.count, 0) });
    return w;
  }, []);
  const tall = Math.max(4, ...weeks.map((w) => Math.ceil(w.sum / PER)));
  const best = weeks.reduce((a, b) => (b.sum > a.sum ? b : a));
  const [ref, seen] = useInView<HTMLDivElement>("0px 0px -22% 0px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pick, setPick] = useState<number | null>(null);

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let raf = 0, dead = false;
    const sprite = new Image();
    sprite.src = art("k-ball");
    const still = prefersReducedMotion();
    let t0 = 0;
    const paint = (t: number) => {
      const r = c.getBoundingClientRect(), dpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (!r.width) return;
      if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
      const cw = c.width / weeks.length, d = Math.min(cw * 0.98, c.height / (tall + 0.4)), step = Math.min(d * 0.97, (c.height - d) / Math.max(1, tall - 1));
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = "rgba(255,255,255,.10)";
      weeks.forEach((_, i) => { ctx.beginPath(); ctx.roundRect(cw * (i + 0.5) - d * 0.32, c.height - d * 0.16, d * 0.64, d * 0.16, d * 0.08); ctx.fill(); });
      if (!seen) return;
      if (!t0) t0 = t;
      let moving = false;
      weeks.forEach((w, i) => {
        const k = Math.ceil(w.sum / PER);
        for (let j = 0; j < k; j++) {
          const rest = c.height - d * 0.16 - d - j * step, at = i * 16 + j * 34, q = still ? 1 : (t - t0 - at) / 520;
          if (q <= 0) { moving = true; continue; }
          let y = rest;
          if (q < 1) {
            moving = true;
            // Falls, touches down at 70% and hops once.
            y = q < 0.7 ? -d + (rest + d) * (q / 0.7) ** 2 : rest - d * 0.9 * 4 * ((q - 0.7) / 0.3) * (1 - (q - 0.7) / 0.3);
          }
          ctx.drawImage(sprite, cw * (i + 0.5) - d * 0.555, y - d * 0.055, d * 1.11, d * 1.11);
        }
      });
      if (moving) raf = requestAnimationFrame(paint);
    };
    const start = () => { if (!dead) { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); } };
    sprite.decode().then(start, start);
    const ro = new ResizeObserver(() => { if (t0) t0 = -1e6; start(); });
    ro.observe(c);
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [seen, tall, weeks]);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPick(Math.max(0, Math.min(weeks.length - 1, Math.floor(((e.clientX - r.left) / r.width) * weeks.length))));
  };
  const w = pick != null ? weeks[pick] : null;
  const months = weeks.map((x, i) => ({ i, m: fmt(x.from, { month: "short" }) })).filter((x, i, a) => i > 0 && x.m !== a[i - 1].m && x.i < weeks.length - 2);
  const hidden = DATA.breakdown?.private;

  return (
    <section id="github" className="year" aria-labelledby="github-title">
      <div className="wrap">
        <div className="year-head">
          <h2 id="github-title">A year on GitHub</h2>
          <p>
            {n(DATA.total)} contributions in the last twelve months.
            {hidden ? ` ${n(hidden)} of them are in private client repositories, which GitHub counts without showing the code.` : ""}
          </p>
        </div>
        <figure>
          <div ref={ref} className="year-plot" onPointerMove={point} onPointerDown={point} onPointerLeave={() => setPick(null)}>
            <canvas ref={canvas} role="img" aria-label={`Contributions by week over the last year: ${n(DATA.total)} in total, the busiest week starting ${fmt(best.from, { day: "numeric", month: "long" })} with ${n(best.sum)}.`} />
            {pick != null && <span className="year-pick" style={{ left: `${((pick + 0.5) / weeks.length) * 100}%` }} aria-hidden />}
          </div>
          <div className="year-months" aria-hidden>{months.map((x) => <span key={x.i} style={{ left: `${((x.i + 0.5) / weeks.length) * 100}%` }}>{x.m}</span>)}</div>
          <figcaption>{w ? `Week of ${fmt(w.from, { day: "numeric", month: "long", year: "numeric" })}: ${n(w.sum)} contribution${w.sum === 1 ? "" : "s"}` : `Each column is a week and each ball is up to ${PER} contributions.`}</figcaption>
        </figure>
        <dl className="year-nums">
          <div><dd>{featuredProjects.length + moreProjects.length}</dd><dt>projects built</dt></div>
          {DATA.publicRepos != null && <div><dd>{DATA.publicRepos}</dd><dt>public repositories</dt></div>}
          <div><dd>2022</dd><dt>freelancing since</dt></div>
        </dl>
      </div>
    </section>
  );
}
