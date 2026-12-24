"use client";

import { useEffect } from "react";

/**
 * Draws `data-draw` elements once, as they come into view. Everything is
 * complete in the page as sent, so nothing is lost without JavaScript.
 */
export function DrawOnView() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = [...document.querySelectorAll<HTMLElement>("[data-draw]")]
      .filter((el) => el.getBoundingClientRect().top > innerHeight);
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.draw = "go";
        seen.unobserve(target);
      }
    }, { rootMargin: "0px 0px -28%" });
    for (const el of waiting) {
      el.dataset.draw = "wait";
      seen.observe(el);
    }
    return () => {
      seen.disconnect();
      waiting.forEach((el) => { el.dataset.draw = ""; });
    };
  }, []);
  return null;
}
