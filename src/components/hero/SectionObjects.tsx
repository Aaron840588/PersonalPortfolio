"use client";

import { useEffect } from "react";

import { supportsWebGL } from "./webgl";

/** Swaps the section stills for live objects once one of them is getting close. */
export function SectionObjects() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slots = [...document.querySelectorAll<HTMLElement>("[data-object]")];
    let stop: (() => void) | null = null;
    let run = 0;
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      const mine = ++run;
      import("./objects")
        .then(({ turnObjects }) => {
          if (mine === run) stop = turnObjects(slots);
        })
        .catch(() => {});
    }, { rootMargin: "150% 0px" });
    const start = () => {
      run += 1;
      near.disconnect();
      stop?.();
      stop = null;
      if (!motion.matches && supportsWebGL()) slots.forEach((slot) => near.observe(slot));
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      run += 1;
      motion.removeEventListener("change", start);
      near.disconnect();
      stop?.();
    };
  }, []);
  return null;
}
