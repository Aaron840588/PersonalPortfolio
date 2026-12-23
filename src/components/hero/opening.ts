/**
 * The order in which the 3D scenes get ready. Lighting for the section objects
 * is prepared while the hero still shows its picture, where a busy moment cannot
 * be seen. Their models follow once the hero is live.
 */
function latch() {
  let open = () => {};
  const done = new Promise<void>((resolve) => { open = resolve; });
  return { open, done };
}

export const opening = { studio: latch(), hero: latch() };

/** Start over, for example on coming back to the home page. */
export function reopen() {
  opening.studio = latch();
  opening.hero = latch();
}

/** Wait for a step, but never longer than `ms`: neither scene may block the other. */
export const within = (ms: number, step: Promise<unknown>) =>
  Promise.race([step, new Promise((resolve) => setTimeout(resolve, ms))]);
