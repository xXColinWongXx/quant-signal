"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
const query = "(prefers-reduced-motion: reduce)";
const subscribe = (callback: () => void) => {
  const media = matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const clientSnapshot = () => matchMedia(query).matches;
const serverSnapshot = () => false;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function useArchiveMotion() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const enabled = !paused && !reduced;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let frame = 0;
    const hero = element.querySelector<HTMLElement>("[data-hero]");
    const document = element.querySelector<HTMLElement>("[data-document]");
    const history = element.querySelector<HTMLElement>("[data-history]");
    const reveals = [...element.querySelectorAll<HTMLElement>("[data-reveal]")];
    element.dataset.motion = enabled ? "on" : "off";
    const update = () => {
      frame = 0;
      // Read layout first, then write transforms. Only three scene bounds plus unrevealed text.
      const heroBounds = hero?.getBoundingClientRect();
      const paperBounds = document?.getBoundingClientRect();
      const historyBounds = history?.getBoundingClientRect();
      const visible = reveals.filter(node => !node.dataset.visible && node.getBoundingClientRect().top < innerHeight * .94);
      const heroProgress = heroBounds ? clamp(-heroBounds.top / heroBounds.height) : 0;
      const paperProgress = paperBounds ? clamp((innerHeight - paperBounds.top) / (innerHeight * .7)) : 1;
      const historyProgress = historyBounds ? clamp(-historyBounds.top / Math.max(1, historyBounds.height - innerHeight)) : 0;
      element.style.setProperty("--hero-travel", `${enabled ? heroProgress * 80 : 0}px`);
      element.style.setProperty("--hero-progress", String(enabled ? heroProgress : 0));
      element.style.setProperty("--paper-arrival", String(enabled ? paperProgress : 1));
      element.style.setProperty("--history-progress", String(enabled ? historyProgress : 1));
      if (history) history.dataset.step = String(enabled ? Math.min(2, Math.floor(historyProgress * 3)) : 2);
      visible.forEach(node => { node.dataset.visible = "true"; });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
    };
  }, [enabled]);

  return { root, paused, reduced, toggle: () => setPaused(value => !value) };
}
