"use client";

import { useEffect } from "react";

import { opening, reopen } from "./opening";
import { supportsWebGL } from "./webgl";

/** Swaps the section stills for live objects. */
export function SectionObjects() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slots = [...document.querySelectorAll<HTMLElement>("[data-object]")];
    let stop: (() => void) | null = null;
    let run = 0;
    let later = 0;
    // The canvas and its lighting are made at once, behind the hero's picture.
    const prepare = async () => {
      const mine = run;
      try {
        const { turnObjects } = await import("./objects");
        if (mine === run) stop = turnObjects(slots);
      } catch {
        // The stills stay in place.
      }
      opening.studio.open();
    };
    const start = () => {
      run += 1;
      window.clearTimeout(later);
      stop?.();
      stop = null;
      reopen();
      // Let the headline paint first.
      if (!motion.matches && supportsWebGL()) later = window.setTimeout(prepare, 150);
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
