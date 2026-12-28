import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Lock, Menu, Search, X } from "lucide-react";
import {
  HANDLE, LINKS, PROCESS, SOCIALS, companies, featuredProjects, moreProjects, research, services, skillGroups,
  type Line, type Project, type Social,
} from "./data";
import { Matrix, ResumeLauncher, Toaster, useKonami } from "./Extras";
import Hire from "./Hire";
import { prefersReducedMotion } from "./hooks";
import Palette from "./Palette";
import { Run } from "./run/engine";
import { Face } from "./run/Face";
import { Machine, at } from "./run/Machine";
import { RADIUS, SCENES, art, slot, type SceneId } from "./run/scenes";
import { emit } from "./store";
import Year from "./Year";

/* "The run": the page is one long wall with a machine on it. Press the button and a ball, somebody's request, rolls
   through the four kinds of work I do. Each kind of work keeps its colour for the rest of the page. */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const TOTAL = featuredProjects.length + moreProjects.length;
const NAV = [
  { id: "services", label: "What I build" },
  { id: "work", label: "Work" },
  { id: "process", label: "Process" },
  { id: "companies", label: "Companies" },
  { id: "contact", label: "Contact" },
];
const COLOR: Record<Line, string> = { backend: "gold", automation: "pink", commerce: "green", iot: "sky" };
const nth = (n: number) => ({ ["--i" as string]: n }) as CSSProperties;

export default function Portfolio() {
  const main = useRef<HTMLElement>(null);
  const run = useRef<Run | null>(null);
  useKonami();
  useReveal();
  useEffect(() => {
    const r = new Run(main.current!);
    run.current = r;
    document.documentElement.classList.add("ready");
    return () => { r.destroy(); run.current = null; };
  }, []);
  const press = useCallback(() => run.current?.press(), []);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" ref={main}>
        <Hero onPress={press} />
        <Services />
        <Work />
        <Year />
        <Process />
        <Companies />
        <Tools />
        <Research />
        <Contact />
      </main>
      <Toaster />
      <Matrix />
      <Hire />
      <ResumeLauncher />
      <Palette />
    </>
  );
}

/** Marks [data-in] elements once they are on screen. Nothing is hidden unless this has run. */
function useReveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-in]")];
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    document.documentElement.classList.add("motion");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ---------------------------------------------------------------- header */

function Header() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const close = useCallback(() => { setOpen(false); btn.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement, prev = root.style.overflow;
    root.style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;
      const f = [btn.current!, ...sheet.current!.querySelectorAll<HTMLElement>("a, button")], i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener("keydown", key);
    return () => { root.style.overflow = prev; window.removeEventListener("keydown", key); };
  }, [open, close]);
  return (
    <>
      <header className="top">
        <a className="top-name" href="#top" onClick={() => setOpen(false)}><img src={art("k-ball")} alt="" width={22} height={22} />Rakibul Hasan</a>
        <nav className="top-nav" aria-label="Sections"><ul>{NAV.map((x) => <li key={x.id}><a href={`#${x.id}`}>{x.label}</a></li>)}</ul></nav>
        <button type="button" className="top-icon top-search" onClick={() => emit("palette")} aria-label="Search the site" aria-keyshortcuts="Control+K Meta+K"><Search size={19} aria-hidden /></button>
        <button type="button" className="btn btn-red top-cta" onClick={() => emit("hire")}>Start a brief</button>
        <button type="button" ref={btn} className="top-icon top-menu" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu" aria-label={open ? "Close the menu" : "Open the menu"}>{open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}</button>
      </header>
      <div id="menu" ref={sheet} className={`menu${open ? " open" : ""}`} inert={!open}>
        <nav aria-label="Menu">
          <ul>{NAV.map((x, i) => <li key={x.id} style={nth(i)}><a href={`#${x.id}`} onClick={() => setOpen(false)}>{x.label}</a></li>)}</ul>
        </nav>
        <div className="menu-foot">
          <button type="button" className="btn btn-white" onClick={() => { setOpen(false); emit("resume"); }}>Get my resume</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setOpen(false); emit("palette"); }}>Search the site</button>
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- hero */

function Hero({ onPress }: { onPress: () => void }) {
  const title = "I’m Rakibul. I build what happens after you press the button.";
  return (
    <section id="top" className="hero b-blue" aria-labelledby="hero-title">
      <div className="wrap hero-in">
        <div className="hero-txt">
          <h1 id="hero-title">{title.split(" ").map((w, i) => <span key={i}><span className="hw" style={nth(i)}>{w}</span>{" "}</span>)}</h1>
          <div className="hero-sub">
            <p>APIs, online stores, AI automations and ESP32 devices for businesses. I’m a freelance backend and automation developer in Dhaka, and I research <span className="nb">low-cost</span> IoT at Daffodil International University.</p>
            <div className="acts">
              <button type="button" className="btn btn-red" onClick={() => emit("hire")}>Start a project brief</button>
              <button type="button" className="btn btn-ghost" onClick={() => emit("resume")}>Get my resume</button>
            </div>
          </div>
        </div>
        <Machine id="m0" eager className="hero-mod">
          <img className="me" src={art("me-s")} srcSet={`${art("me-s")} 453w, ${art("me-l")} 730w`} sizes="(max-width: 960px) min(58vw, 300px), 390px" width={730} height={1208} alt="Rakibul Hasan in a grey waistcoat and red tie" decoding="async" fetchPriority="high" />
          <span className="glass" style={at("m0", 9.4, 6.25, undefined, 4.85)} aria-hidden />
          <button type="button" className="press" style={at("m0", SCENES.m0.button![0], SCENES.m0.button![1])} onClick={onPress} aria-label="Press the button and watch the machine run"><i aria-hidden /></button>
        </Machine>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- the four kinds of work */

const SCENE_OF: Record<Line, SceneId> = { backend: "m1", automation: "m2", commerce: "m3", iot: "m4" };
const kinds = (p: Project): Line[] => [...(p.line ? [p.line] : []), ...(p.also ?? [])];

function Services() {
  return (
    <div id="services">
      {services.map((s, i) => {
        const id = SCENE_OF[s.key], works = featuredProjects.filter((p) => kinds(p).includes(s.key));
        return (
          <section key={s.key} id={`s-${s.key}`} className={`band b-${COLOR[s.key]} ${i % 2 ? "left" : "right"}`} aria-labelledby={`s-${s.key}-t`}>
            <div className="wrap">
              {i === 0 && <header className="lead"><h2>What I build</h2><p>Four kinds of work. Most projects mix two or three of them.</p></header>}
              <div className="band-in">
                <Machine id={id}>
                  {id === "m2" && [0, 1, 2, 3].map((k) => <span key={k} className="belt-card" aria-hidden><img src={art("k-dots")} alt="" /><img src={art("k-tick")} alt="" /></span>)}
                  {id === "m3" && <span className="sign" style={at("m3", SCENES.m3.sign![1][0], SCENES.m3.sign![1][1])} lang="bn" aria-hidden><b>বন্ধ</b><b>খোলা</b></span>}
                  {id === "m4" && <Face style={at("m4", SCENES.m4.face![0][0], SCENES.m4.face![0][1], SCENES.m4.face![1][0] - SCENES.m4.face![0][0], SCENES.m4.face![1][1] - SCENES.m4.face![0][1])} />}
                </Machine>
                <div className="txt">
                  <h3 id={`s-${s.key}-t`}>{s.title}</h3>
                  <p>{s.text}</p>
                  <p className="used">Used in {works.map((p, k) => <span key={p.name}>{k > 0 && (k === works.length - 1 ? " and " : ", ")}<a href={`#p-${slug(p.name)}`}>{p.name}</a></span>)}</p>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- work */

const ART: Record<string, string> = { "BuildIoT BD": "buildiot", "Mira Robo": "mira", TradingSpark: "trading", ShopTalk: "shoptalk", Replixon: "replixon", InstaMiner: "instaminer" };

function Links({ p }: { p: Project }) {
  if (!p.code && !p.live) return !p.private ? null : <span className="priv"><Lock size={14} aria-hidden /> Private repository</span>;
  return (
    <>
      {p.live && <a href={p.live} target="_blank" rel="noreferrer">Live site<span className="sr-only"> for {p.name}</span><ArrowUpRight size={16} aria-hidden /></a>}
      {p.code && <a href={p.code} target="_blank" rel="noreferrer">Source code<span className="sr-only"> for {p.name}</span><ArrowUpRight size={16} aria-hidden /></a>}
    </>
  );
}

function Card({ p }: { p: Project }) {
  const [more, setMore] = useState(false);
  const a = ART[p.name], long = p.description.length > 190;
  return (
    <li id={`p-${slug(p.name)}`} className={`card b-${COLOR[p.line ?? "backend"]}${more ? " more" : ""}`} data-in>
      <div className="card-art"><img src={art(`a-${a}-s`)} srcSet={`${art(`a-${a}-s`)} 540w, ${art(`a-${a}`)} 900w`} sizes="(max-width: 960px) 84vw, 520px" width={900} height={900} alt="" loading="lazy" decoding="async" /></div>
      <div className="card-txt">
        <h3>{p.name}</h3>
        <p className="card-kind">{p.kind.split(" · ").join(", ")}</p>
        <p className="card-desc">{p.description}</p>
        {long && <button type="button" className="card-more" onClick={() => setMore((v) => !v)} aria-expanded={more}>{more ? "Show less" : "Read more"}<span className="sr-only"> about {p.name}</span></button>}
        <p className="card-stack">{p.stack.join(", ")}</p>
        <p className="card-links"><Links p={p} /></p>
      </div>
    </li>
  );
}

function Work() {
  return (
    <section id="work" className="work" aria-labelledby="work-title">
      <div className="wrap">
        <header className="head">
          <h2 id="work-title">Selected work</h2>
          <p>Production systems for clients and my own products. Private repositories are described without code, and I’m happy to walk you through them on a call.</p>
        </header>
      </div>
      <ol className="cards wrap">{featuredProjects.map((p) => <Card key={p.name} p={p} />)}</ol>
      <div className="wrap also">
        <h3>Also built</h3>
        <div className="rows">
          {moreProjects.map((p) => (
            <details key={p.name} name="also">
              <summary><span className="row-name">{p.name}</span><span className="row-kind">{p.kind.split(" · ").join(", ")}</span><i aria-hidden /></summary>
              <div className="row-body">
                <p>{p.description}</p>
                <p className="row-stack">{p.stack.join(", ")}</p>
                <p className="card-links"><Links p={p} /></p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- process */

function Process() {
  return (
    <section id="process" className="process" aria-labelledby="process-title">
      <div className="wrap">
        <header className="head">
          <h2 id="process-title">How we’d work together</h2>
          <p>From first message to launch, you always know what I’m building and what comes next.</p>
        </header>
        <ol className="steps">
          {PROCESS.map((s, i) => (
            <li key={s.title} style={nth(i)}>
              <img data-step data-cx="0.3958" data-cy="0.198" src={art(`step${i + 1}`)} width={422} height={383} alt="" loading="lazy" decoding="async" />
              <div><h3>{s.title}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- companies */

function Logo({ name }: { name: string }) {
  const base = import.meta.env.BASE_URL;
  if (name === "Gikpik") return <img src={`${base}companies/gikpik.svg`} alt="" width={64} height={64} loading="lazy" />;
  if (name === "BuildIoT Lab") return <img src={`${base}companies/buildiot-lab.png`} alt="" width={781} height={188} loading="lazy" />;
  return <span className="co-word" aria-hidden><b>Build</b>IoT <i>BD</i></span>;
}

function Companies() {
  return (
    <section id="companies" className="co" aria-labelledby="companies-title">
      <div className="wrap">
        <header className="head">
          <h2 id="companies-title">Companies</h2>
          <p>Gikpik, BuildIoT Lab and BuildIoT BD are companies I build for and with. Alongside freelance work, I build the technical side of each.</p>
        </header>
        <ul>
          {companies.map((c) => (
            <li key={c.name}>
              <div className={`co-logo l-${slug(c.name)}`}><Logo name={c.name} /></div>
              <h3>{c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.name}<ArrowUpRight size={20} aria-hidden /></a> : c.name}</h3>
              <p>{c.description}</p>
              <p className="co-role">{c.role}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- tools: the cabinet's drawers, labels out */

function Tools() {
  return (
    <section id="skills" className="tools b-gold" aria-labelledby="skills-title">
      <div className="wrap">
        <header className="head">
          <h2 id="skills-title">Tools I use</h2>
          <p>Chosen per project. Most of my production work is in TypeScript, Python and PHP.</p>
        </header>
        <dl className="cab" data-in>
          {skillGroups.map((g, i) => (
            <div key={g.label} style={nth(i)}><dt>{g.label}</dt><dd>{g.items.join(", ")}</dd><i aria-hidden /></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- research */

function Research() {
  return (
    <section id="research" className="res" aria-labelledby="research-title">
      <div className="wrap">
        <header className="head">
          <h2 id="research-title">Research</h2>
          <p>Early-stage ideas I am exploring alongside my degree. Details will be shared when they are ready.</p>
        </header>
        <ul>{research.map((r) => <li key={r.title}><h3>{r.title}</h3><p>{r.summary}</p></li>)}</ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- contact */

function CopyEmail() {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="copy" onClick={async () => {
      try { await navigator.clipboard.writeText(LINKS.email); setDone(true); window.setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked */ }
    }}>{done ? "Copied" : "Copy"}<span className="sr-only"> email address</span></button>
  );
}

const SOCIAL_GROUPS: { group: Social["group"]; label: string }[] = [
  { group: "Hire", label: "Work with me" },
  { group: "Message", label: "Message" },
  { group: "Social", label: "Social" },
  { group: "Skills", label: "Practice and data" },
  { group: "Personal", label: "Personal" },
];

function Contact() {
  return (
    <section id="contact" className="contact b-blue" aria-labelledby="contact-title">
      <div className="wrap contact-in">
        <div className="contact-txt">
          <h2 id="contact-title"><span>{TOTAL} built.</span> The next one is yours.</h2>
          <p>I take on freelance backend, automation and <span className="nb">e-commerce</span> work. The quickest start is a short brief: six questions, about 30 seconds.</p>
          <div className="acts">
            <button type="button" className="btn btn-red" onClick={() => emit("hire")}>Start a project brief</button>
            <button type="button" className="btn btn-ghost" onClick={() => emit("resume")}>Get my resume, CV or portfolio</button>
          </div>
          <p className="mail"><a href={`mailto:${LINKS.email}`}>{LINKS.email}</a><CopyEmail /></p>
          <p className="cv-link">Need my CV? <a href="/cv/">Read it in full</a> or <a href="/cv/short/">on one page</a></p>
        </div>
        <Machine id="m5">
          <span className="tray-balls" data-n={TOTAL} aria-hidden>
            {Array.from({ length: TOTAL }, (_, k) => { const [x, y] = slot(k), d = RADIUS * 2.24; return <img key={k} src={art("k-ball")} alt="" loading="lazy" style={{ ...at("m5", x - d / 2, y - d / 2, d) }} />; })}
          </span>
          <img className="lip" src={art("m5-front")} alt="" loading="lazy" style={at("m5", SCENES.m5.img.x, SCENES.m5.img.y, SCENES.m5.img.w, SCENES.m5.img.h)} />
        </Machine>
      </div>
      <div className="wrap soc">
        <h3>Find me everywhere as @{HANDLE}</h3>
        <div>
          {SOCIAL_GROUPS.map((g) => (
            <div key={g.group}>
              <h4>{g.label}</h4>
              <ul>{SOCIALS.filter((s) => s.group === g.group).map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noreferrer me">{s.name}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
      <Foot />
    </section>
  );
}

function Foot(): ReactNode {
  return (
    <footer className="wrap foot">
      <p suppressHydrationWarning>© {new Date().getFullYear()} O.F.M. Rakibul Hasan</p>
      <p><button type="button" onClick={() => emit("palette")}>Search the site</button><a href="/cv/">CV</a><a href="#top">Back to top</a></p>
    </footer>
  );
}
