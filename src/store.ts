import { useEffect } from "react";

/* Page-wide events: the terminal, buttons and keyboard shortcuts talk through these. */
type EventName = "hire" | "resume" | "palette" | "matrix" | "toast" | "run";
export const emit = (name: EventName, detail?: unknown) => {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(`rx:${name}`, { detail }));
};
export function useRxEvent<T = unknown>(name: EventName, handler: (detail: T) => void) {
  useEffect(() => {
    const h = (e: Event) => handler((e as CustomEvent<T>).detail);
    window.addEventListener(`rx:${name}`, h);
    return () => window.removeEventListener(`rx:${name}`, h);
  }, [name, handler]);
}

export type Toast = { kind: "tip"; title: string; body?: string; action?: { label: string; event: EventName; detail?: unknown } };
