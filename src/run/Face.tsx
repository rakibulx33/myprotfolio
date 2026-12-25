import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../hooks";

/** The robot's screen. It sleeps until the ball drops in, then looks at the pointer, blinks, and smiles when the ball leaves. */
export function Face({ style }: { style: React.CSSProperties }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const c = (v: number) => Math.max(-1, Math.min(1, v));
        el.style.setProperty("--lx", `${(c((e.clientX - r.left - r.width / 2) / 500) * 14).toFixed(1)}px`);
        el.style.setProperty("--ly", `${(c((e.clientY - r.top - r.height / 2) / 400) * 9).toFixed(1)}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <svg ref={ref} className="face" style={style} viewBox="0 0 394 216" aria-hidden focusable="false">
      <g className="f-sleep"><path d="M86 108h64M244 108h64" /><text x="318" y="56">z</text><text x="344" y="36">z</text></g>
      <g className="f-look"><rect x="96" y="58" width="44" height="78" rx="22" /><rect x="254" y="58" width="44" height="78" rx="22" /><path d="M176 160q21 14 42 0" /></g>
      <g className="f-happy"><path d="M84 118q34 -58 68 0M242 118q34 -58 68 0M164 150q33 34 66 0" /></g>
    </svg>
  );
}
