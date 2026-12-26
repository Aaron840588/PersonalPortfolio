"use client";

import Lenis from "lenis";
import { useEffect } from "react";

import { frameTime, scroller } from "./scroller";

const HEADER_OFFSET = -88;

export function SmoothScroll() {
  useEffect(() => {
    // Touch devices already have native momentum scrolling; only smooth wheel input.
    const skip =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches;
    if (skip) return;

    const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 0.95 });
    scroller.lenis = lenis;
    let frame = requestAnimationFrame(function raf() {
      if (!scroller.driven) lenis.raf(frameTime());
      frame = requestAnimationFrame(raf);
    });

    // Ends a glide that is still under way. It also takes over the real position,
    // which a native scroll (keyboard, scrollbar, scrollIntoView) leaves Lenis unaware of.
    const halt = () => lenis.scrollTo(window.scrollY, { immediate: true, force: true });

    // Same-page anchor links: let Lenis own the scroll so it never fights a native jump.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || link.target === "_blank" || link.hasAttribute("download")) return;
      // Otherwise a glide to Work would carry on after a click on the logo.
      halt();
      if (url.pathname !== window.location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      // The skip link keeps native behaviour so keyboard focus moves with it.
      if (!target || target.id === "main-content") return;
      event.preventDefault();
      event.stopPropagation();
      history.pushState(null, "", url.hash);
      const top = target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET;
      lenis.scrollTo(Math.max(0, top), { force: true });
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", halt);

    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", halt);
      cancelAnimationFrame(frame);
      scroller.lenis = null;
      lenis.destroy();
    };
  }, []);

  return null;
}
