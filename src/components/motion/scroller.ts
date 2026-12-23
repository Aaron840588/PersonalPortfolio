import type Lenis from "lenis";

/**
 * The page's smooth scroller. The hero hands its clock to GSAP so the wheel
 * easing and the 3D timeline advance in the same frame instead of racing.
 */
export const scroller: { lenis: Lenis | null; driven: boolean } = { lenis: null, driven: false };

/**
 * The time of the frame being drawn. Unlike performance.now(), it does not vary
 * with how busy the page is, so equal frames move the page by equal steps.
 */
export const frameTime = () => Number(document.timeline.currentTime ?? performance.now());

let moved = 0;
if (typeof window !== "undefined") {
  window.addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
}

/**
 * Wait for a pause in the scrolling, so setup never makes the page skip.
 * `urgent` ends the wait early when the result is about to be seen.
 */
export async function atRest(urgent: () => boolean = () => false) {
  while (performance.now() - moved < 280 && !urgent()) {
    await new Promise((resolve) => setTimeout(resolve, 90));
  }
  await new Promise<unknown>((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(resolve, { timeout: 160 });
    else setTimeout(resolve, 30);
  });
}
