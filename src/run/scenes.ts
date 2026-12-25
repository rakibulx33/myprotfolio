import data from "./scenes.json";

/* The machine's scenes. The pictures are rendered in Blender (art/, see README) and measured in "units": one scene is
   10 units wide and the ball is 0.72 across, so everything keeps its place at any size. */

export type Pt = [number, number];
export type Patch = { x: number; y: number; w: number; h: number; n: number; c: number; u?: number };
export type Size = { w: number; h: number; patches: Record<string, Patch> };
export type Scene = {
  w: number; h: number;
  img: { x: number; y: number; w: number; h: number };
  /** Where the centre of the ball goes. */
  path: Pt[];
  l: Size; s: Size;
  belt?: Pt[]; face?: Pt[]; belly?: Pt; button?: Pt; sign?: Pt[]; floor?: Pt[];
};
export type SceneId = "m0" | "m1" | "m2" | "m3" | "m4" | "m5";
export const SCENES = data as unknown as Record<SceneId, Scene>;
export const RADIUS = 0.36;

const files = import.meta.glob("../assets/run/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
/** The address of a picture, e.g. art("m1-l"). */
export const art = (name: string) => files[`../assets/run/${name}.webp`];

/** Stretches where the ball is inside something: from path point `a` to `b`, hidden between the heights `in` and `out`. */
export const TUNNELS: Partial<Record<SceneId, { a: number; b: number; in: number; out: number }[]>> = {
  m0: [{ a: -1, b: 1, in: -9, out: 4.29 }],
  m1: [{ a: 2, b: 6, in: 3.25, out: 9.78 }],
  m3: [{ a: 2, b: 6, in: 2.5, out: 9.86 }],
  m4: [{ a: 2, b: 6, in: 2.97, out: 10.5 }, { a: 7, b: 99, in: 12.41, out: 99 }],
  m5: [{ a: -1, b: 1, in: -9, out: 1.49 }],
};

/** Where the k-th ball rests in the last tray: rows of 9 and 8, in units of scene m5. */
export function slot(k: number): Pt {
  const [[x0, y0], [x1]] = SCENES.m5.floor!, d = RADIUS * 2, gap = (x1 - x0 - d) / 8;
  let row = 0, i = k;
  while (i >= (row % 2 ? 8 : 9)) { i -= row % 2 ? 8 : 9; row++; }
  return [x0 + RADIUS + gap * (i + (row % 2 ? 0.5 : 0)), y0 - row * Math.sqrt(d * d - (gap / 2) ** 2) * 0.94];
}
