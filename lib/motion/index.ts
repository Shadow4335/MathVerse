"use client";
import { createContext, createElement, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useInView, animate, type Variants, type Transition } from "motion/react";

export type MotionSetting = "full" | "reduced" | "off";
export const MOTION_KEY = "mv-motion";

const Ctx = createContext<{ setting: MotionSetting; effective: MotionSetting; set: (s: MotionSetting) => void }>({ setting: "full", effective: "full", set: () => {} });
export const useMotionSetting = () => useContext(Ctx);

/** Full/Reduced/Off setting, persisted; OS prefers-reduced-motion downgrades "full" to "reduced". */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [setting, setS] = useState<MotionSetting>("full");
  const [os, setOs] = useState(false);
  useEffect(() => {
    const s = localStorage.getItem(MOTION_KEY) as MotionSetting | null; if (s) setS(s);
    const mq = matchMedia("(prefers-reduced-motion: reduce)"); setOs(mq.matches);
    const h = () => setOs(mq.matches); mq.addEventListener("change", h); return () => mq.removeEventListener("change", h);
  }, []);
  const effective: MotionSetting = setting === "full" && os ? "reduced" : setting;
  useEffect(() => { document.documentElement.dataset.motion = effective === "full" ? "full" : effective; }, [effective]);
  const set = (s: MotionSetting) => { localStorage.setItem(MOTION_KEY, s); setS(s); };
  return createElement(Ctx.Provider, { value: { setting, effective, set } }, children);
}
export const useIsFull = () => useMotionSetting().effective === "full";

export const spring: Transition = { type: "spring", stiffness: 380, damping: 24 };
export const drawEase = [0.65, 0, 0.35, 1] as const;

/** Page transition: outgoing slides up 12px + fades; incoming settles from -1deg. */
export const pageTransition: Variants = {
  initial: { opacity: 0, y: -10, rotate: -1 },
  animate: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.3, ease: drawEase } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.18 } },
};
export const pageTransitionReduced: Variants = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.15 } }, exit: { opacity: 0, transition: { duration: 0.1 } } };

/** Headline word pop: scale .9->1, random +-2deg, 60ms stagger. */
export const wordContainer: Variants = { animate: { transition: { staggerChildren: 0.06 } } };
export const wordPop = (rot = 0): Variants => ({ initial: { opacity: 0, scale: 0.9, rotate: rot }, animate: { opacity: 1, scale: 1, rotate: 0, transition: spring } });

export const hoverLift = { whileHover: { y: -3 }, whileTap: { scale: 0.98 }, transition: spring };
export const wiggle = { rotate: [0, -4, 4, 0], transition: { duration: 0.3 } };
export const stickySlap: Variants = { initial: { scale: 1.2, rotate: -6, opacity: 0 }, animate: { scale: 1, rotate: -2, opacity: 1, transition: spring }, exit: { opacity: 0, scale: 0.9 } };
export const foldOpen: Variants = { initial: { scaleY: 0, opacity: 0 }, animate: { scaleY: 1, opacity: 1, transition: { duration: 0.35, ease: drawEase } } };
export const stepWrite: Variants = { initial: { clipPath: "inset(0 100% 0 0)" }, animate: { clipPath: "inset(0 0% 0 0)", transition: { duration: 0.4 } } };
export const chipFlip: Variants = { initial: { rotateY: 90 }, animate: { rotateY: 0, transition: spring } };
export const medalSwing: Variants = { initial: { rotate: -25, opacity: 0 }, animate: { rotate: 0, opacity: 1, transition: { type: "spring", stiffness: 200, damping: 10 } } };

/** shake(el): soft horizontal shake, 3 cycles of 6px. No-op unless motion is Full. */
export function shake(el: Element | null, full = true) {
  if (!el || !full) return;
  animate(el, { x: [0, -6, 6, -6, 6, -6, 6, 0] }, { duration: 0.4 });
}

/** useDrawOnView: draws every <path> inside [data-draw] (pathLength 0->1) once, when scrolled into view. */
export function useDrawOnView<T extends Element = HTMLElement>() {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const full = useIsFull();
  useEffect(() => {
    if (!inView || !full || !ref.current) return;
    ref.current.querySelectorAll<SVGGeometryElement>("[data-draw] path, [data-draw] line, [data-draw] polyline, [data-draw] circle").forEach((p, i) => {
      p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; p.style.strokeDashoffset = "1";
      animate(p, { strokeDashoffset: 0 }, { duration: 0.8, ease: drawEase, delay: i * 0.04 });
    });
  }, [inView, full]);
  return ref;
}

/** Visible-tab + onscreen gate for ambient loops. */
export function useAmbient<T extends Element = HTMLElement>() {
  const ref = useRef<T>(null);
  const inView = useInView(ref);
  const full = useIsFull();
  const [vis, setVis] = useState(true);
  useEffect(() => { const h = () => setVis(!document.hidden); document.addEventListener("visibilitychange", h); return () => document.removeEventListener("visibilitychange", h); }, []);
  return { ref, active: full && inView && vis };
}

/** celebrate(kind): <=24 absolutely positioned SVG pieces, removed after 1.2s. No-op unless Full. */
export function celebrate(kind: "stars" | "chapter" = "stars", origin?: { x: number; y: number }) {
  if (typeof document === "undefined" || document.documentElement.dataset.motion !== "full") return;
  const n = kind === "chapter" ? 24 : 5;
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:100;overflow:hidden";
  document.body.appendChild(host);
  const ox = origin?.x ?? innerWidth / 2, oy = origin?.y ?? innerHeight / 2;
  const shapes = ["★", "▲", "π"];
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.textContent = kind === "chapter" ? shapes[i % 3] : "★";
    s.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;font:700 ${14 + (i % 3) * 4}px var(--font-patrick);color:${["var(--butter)", "var(--peach)", "var(--ink-indigo)"][i % 3]};-webkit-text-stroke:1px var(--ink-indigo)`;
    host.appendChild(s);
    const a = (i / n) * Math.PI * 2, d = 60 + (i % 4) * 30;
    animate(s, { x: Math.cos(a) * d, y: Math.sin(a) * d + 20, opacity: [1, 1, 0], rotate: (i % 2 ? 1 : -1) * 180 }, { duration: 1.1, ease: "easeOut" });
  }
  setTimeout(() => host.remove(), 1200);
}
