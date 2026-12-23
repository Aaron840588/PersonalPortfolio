"use client";

import { useEffect } from "react";

import { atRest } from "@/components/motion/scroller";

import { supportsWebGL } from "./webgl";

/** Swaps the section stills for live objects. */
export function SectionObjects() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slots = [...document.querySelectorAll<HTMLElement>("[data-object]")];
    let stop: (() => void) | null = null;
    let run = 0;
    let later = 0;
    // Set up early and in a quiet moment, never in the middle of the hero's scroll.
    const prepare = async () => {
      const mine = run;
      const close = () => slots.some((slot) => slot.getBoundingClientRect().top < innerHeight * 1.2);
      try {
        const { turnObjects } = await import("./objects");
        await atRest(close);
        if (mine === run) stop = turnObjects(slots);
      } catch {
        // The stills stay in place.
      }
    };
    const start = () => {
      run += 1;
      window.clearTimeout(later);
      stop?.();
      stop = null;
      // The hero comes first; give it time to appear.
      if (!motion.matches && supportsWebGL()) later = window.setTimeout(prepare, scrollY > innerHeight ? 0 : 1800);
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      run += 1;
      motion.removeEventListener("change", start);
      window.clearTimeout(later);
      stop?.();
    };
  }, []);
  return null;
}
