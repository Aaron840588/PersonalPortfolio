import type Lenis from "lenis";

/**
 * The page's smooth scroller. The hero hands its clock to GSAP so the wheel
 * easing and the 3D timeline advance in the same frame instead of racing.
 */
export const scroller: { lenis: Lenis | null; driven: boolean } = { lenis: null, driven: false };
