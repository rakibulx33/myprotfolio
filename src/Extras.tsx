import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { prefersReducedMotion } from "./hooks";
import { emit, unlock, useRxEvent, type Toast } from "./store";

/* ------------------------------------------------------------------ toasts */
/** Short notices, bottom-left, announced politely to screen readers. */
export function Toaster() {
  const [items, setItems] = useState<(Toast & { id: number })[]>([]);
  const idRef = useRef(0);
  const dismiss = useCallback((id: number) => setItems((list) => list.filter((x) => x.id !== id)), []);
  const push = useCallback((t: Toast) => {
    const id = ++idRef.current;
    setItems((list) => [...list.filter((x) => x.kind !== t.kind), { ...t, id }]);
    window.setTimeout(() => dismiss(id), 10000);
  }, [dismiss]);
  useRxEvent<Toast>("toast", push);

  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          <div className="toast-title">{t.title}</div>
          {t.body && <div className="toast-body">{t.body}</div>}
          {t.action && (
            <button type="button" className="toast-act" onClick={() => { emit(t.action!.event, t.action!.detail); dismiss(t.id); }}>{t.action.label}</button>
          )}
          <button type="button" className="toast-x" aria-label="Dismiss" onClick={() => dismiss(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ résumé builder */
/** Opens the résumé builder on the `resume` event. The builder is its own chunk, fetched the first time it is wanted. */
export function ResumeLauncher() {
  const [Builder, setBuilder] = useState<ComponentType<{ onClose: () => void }> | null>(null);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const show = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setOpen(true);
    import("./Resume")
      .then((m) => setBuilder(() => m.default))
      .catch(() => {
        setOpen(false);
        emit("toast", { kind: "tip", title: "Couldn't load the resume builder", body: "Check your connection and try again." } satisfies Toast);
      });
  }, []);
  useRxEvent("resume", show);
  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus?.({ preventScroll: true });
  }, []);
  return open && Builder ? <Builder onClose={close} /> : null;
}

/* ------------------------------------------------------------------ matrix easter egg */
const PHASES = ["#5fc9f0", "#ffb91f", "#ff8fae", "#2fc48a"];
const RAIN = "অআইঈউএওকখগঘচছজঝটঠডঢণতথদধনপফবভমযরলশষসহড়য়০১২৩৪৫৬৭৮৯01<>/{}[]=+*#$";

/** Digital rain in the site colours, with Bangla letters mixed in. Any key or click exits. */
export function Matrix() {
  const [on, setOn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useCallback(() => { unlock("egg"); setOn(true); }, []);
  useRxEvent("matrix", start);

  useEffect(() => {
    if (!on) return;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduce = prefersReducedMotion();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 18 * dpr;
    let cols = 0;
    let drops: number[] = [];
    const resize = () => {
      c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr;
      cols = Math.ceil(c.width / size);
      drops = Array.from({ length: cols }, () => Math.random() * -50);
      ctx.fillStyle = "#12163a"; ctx.fillRect(0, 0, c.width, c.height);
    };
    resize();
    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 50) return;
      last = t;
      ctx.fillStyle = "rgba(18, 22, 58, 0.17)";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = `600 ${size * 0.82}px ui-monospace, monospace`;
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * size;
        ctx.fillStyle = Math.random() > 0.96 ? "#f2f4ff" : PHASES[i % 4];
        ctx.fillText(RAIN[(Math.random() * RAIN.length) | 0], i * size, y);
        if (y > c.height && Math.random() > 0.97) drops[i] = 0;
        drops[i] += 1;
      }
    };
    if (!reduce) raf = requestAnimationFrame(draw);
    const exit = () => setOn(false);
    const timer = window.setTimeout(exit, 12000);
    const onKey = (e: KeyboardEvent) => { if (e.key !== "Tab") exit(); };
    const arm = window.setTimeout(() => window.addEventListener("keydown", onKey), 250);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(timer); window.clearTimeout(arm);
      window.removeEventListener("keydown", onKey); window.removeEventListener("resize", resize);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="matrix" role="dialog" aria-modal="true" aria-label="Easter egg: digital rain" onClick={() => setOn(false)}>
      <canvas ref={canvas} aria-hidden />
      <div className="matrix-msg">
        <p>You found the rain.</p>
        <p>Every system has a door.</p>
        <p>Mine is a <button type="button" onClick={(e) => { e.stopPropagation(); setOn(false); emit("hire"); }}>project brief</button>.</p>
        <p className="matrix-dim">Click anywhere or press any key to exit.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ konami code */
export function useKonami() {
  useEffect(() => {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === seq[i] ? i + 1 : k === seq[0] ? 1 : 0;
      if (i === seq.length) { i = 0; emit("matrix"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
