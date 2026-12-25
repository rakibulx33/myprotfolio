import type { ReactNode } from "react";
import { SCENES, art, type SceneId } from "./scenes";

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** One scene of the machine. The picture alone is complete; the run (engine.ts) adds the ball and the moving parts. */
export function Machine({ id, eager, className = "", children }: { id: SceneId; eager?: boolean; className?: string; children?: ReactNode }) {
  const m = SCENES[id];
  return (
    <div className={`mod ${className}`} data-mod={id} style={{ aspectRatio: `${m.w} / ${m.h}` }}>
      <img
        className="mod-img" alt="" decoding="async" width={m.l.w} height={m.l.h}
        src={art(`${id}-s`)} srcSet={`${art(`${id}-s`)} ${m.s.w}w, ${art(`${id}-l`)} ${m.l.w}w`} sizes="(max-width: 960px) min(122vw, 634px), min(57vw, 830px)"
        loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"}
        style={{ left: pct(m.img.x / m.w), top: pct(m.img.y / m.h), width: pct(m.img.w / m.w), height: pct(m.img.h / m.h) }}
      />
      {children}
    </div>
  );
}

/** Places something on a scene, in the scene's own units. */
export const at = (id: SceneId, x: number, y: number, w?: number, h?: number) => {
  const m = SCENES[id];
  return { left: pct(x / m.w), top: pct(y / m.h), ...(w != null ? { width: pct(w / m.w) } : {}), ...(h != null ? { height: pct(h / m.h) } : {}) };
};
