/**
 * The order in which the 3D scenes get ready. The section objects are prepared
 * while the hero still shows its picture, where a busy moment cannot be seen.
 * The laptop's files come first; on a slow connection the hero does not wait,
 * and the objects are finished in a quiet moment instead.
 */
function latch() {
  let open = () => {};
  const done = new Promise<void>((resolve) => { open = resolve; });
  return { open, done };
}

export const opening = { files: latch(), objects: latch(), hero: false };

/** Start over, for example on coming back to the home page. */
export function reopen() {
  opening.files = latch();
  opening.objects = latch();
  opening.hero = false;
}

/** Let the page answer a touch before the next piece of setup. */
export const breathe = () => new Promise<void>((resolve) => { setTimeout(resolve); });

/** Wait for a step, but never longer than `ms`: neither scene may block the other. */
export const within = (ms: number, step: Promise<unknown>) =>
  Promise.race([step, new Promise((resolve) => setTimeout(resolve, ms))]);
