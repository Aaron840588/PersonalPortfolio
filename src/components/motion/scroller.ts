import type Lenis from "lenis";

/**
 * The page's smooth scroller. The hero hands its clock to GSAP so the wheel
 * easing and the 3D timeline advance in the same frame instead of racing.
 */
export const scroller: { lenis: Lenis | null; driven: boolean } = { lenis: null, driven: false };

let moved = 0;
if (typeof window !== "undefined") {
  window.addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
}

/**
 * Wait until the visitor has stopped scrolling, so heavy setup never makes the
 * page skip. `urgent` ends the wait early when the result is about to be seen.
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
