const PHONE = "(max-width: 63.999rem)";
const RATIO = 1.6;
/** Slightly past the edges, so the picture's round corners end up out of sight. */
const OVER = 1.04;

const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * The camera going through the laptop's screen. A sharp copy of the page on the
 * screen is laid exactly over it, then both grow together until the copy fills
 * the view. The 3D scene holds still meanwhile, so each step only moves layers.
 */
export function createDive(hero: HTMLElement, sculpture: HTMLElement, canvas: HTMLElement) {
  const stage = hero.querySelector<HTMLElement>(".hero-stage")!;
  const layer = hero.querySelector<HTMLElement>(".hero-dive")!;
  const picture = layer.querySelector<HTMLElement>("img")!;
  const shade = layer.querySelector<HTMLElement>(".hero-dive-shade")!;
  const caption = shade.firstElementChild as HTMLElement;
  let seat = { x: 0, y: 0 };
  let view = { x: 0, y: 0, width: 1, height: 1 };
  let goal = { x: 0, y: 0, width: 1 };
  let last = -1;
  let lastSlide = 0;
  let lastScreen: number[] | undefined;

  /** Reads the layout. Only call this when the size of the window changes. */
  function measure() {
    sculpture.style.transform = "";
    const base = stage.getBoundingClientRect();
    const box = sculpture.getBoundingClientRect();
    seat = { x: box.left - base.left, y: box.top - base.top };
    const phone = window.matchMedia(PHONE).matches;
    // Offsets leave out the canvas's own movement, which show() adds.
    view = { x: seat.x + canvas.offsetLeft, y: seat.y + canvas.offsetTop, width: canvas.offsetWidth, height: canvas.offsetHeight };
    // Phones are too narrow for the whole page: fill the top and show its main column.
    const bar = 4 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const height = (shade.offsetHeight - bar) * (phone ? .68 : 1);
    const width = Math.max(base.width, height * RATIO) * OVER;
    const spare = width - base.width;
    goal = { x: -Math.min(spare, phone ? width * .184 : spare / 2), y: bar - width / RATIO * .02, width };
    picture.style.width = `${width}px`;
    last = -1;
  }

  /**
   * `screen` is where the display sits in the canvas: left, top, right, bottom.
   * `slide` is how far the timeline has moved the canvas sideways.
   */
  function show(progress: number, screen: number[], slide: number) {
    // The camera supplies a new rectangle on resize. Idle ticks allocate nothing.
    if (progress === last && (progress === 0 || (screen === lastScreen && slide === lastSlide))) return;
    last = progress;
    lastSlide = slide;
    lastScreen = screen;
    layer.style.visibility = progress > 0 ? "visible" : "hidden";
    if (progress <= 0) {
      caption.style.visibility = "hidden";
      sculpture.style.transform = sculpture.style.opacity = "";
      return;
    }
    const start = {
      x: view.x + slide + screen[0] * view.width, y: view.y + screen[1] * view.height,
      width: (screen[2] - screen[0]) * view.width,
    };
    // Equal steps multiply the size by the same amount, as walking closer does.
    const width = start.width * (goal.width / start.width) ** progress;
    const distance = goal.width - start.width;
    const share = Math.abs(distance) < .01 ? progress : (width - start.width) / distance;
    const x = start.x + (goal.x - start.x) * share;
    const y = start.y + (goal.y - start.y) * share;
    const grow = width / start.width;
    picture.style.transform = `translate(${x}px, ${y}px) scale(${width / goal.width})`;
    picture.style.opacity = `${ramp(0, .02, progress)}`;
    sculpture.style.transform = `translate(${x - (start.x - seat.x) * grow - seat.x}px, ${y - (start.y - seat.y) * grow - seat.y}px) scale(${grow})`;
    sculpture.style.opacity = `${1 - ramp(.5, .92, progress)}`;
    shade.style.opacity = `${ramp(.66, .96, progress)}`;
    const reveal = ramp(.72, .98, progress);
    // Hide the project link from keyboard navigation until it is legible.
    caption.style.visibility = reveal > .7 ? "visible" : "hidden";
    caption.style.opacity = `${reveal}`;
    caption.style.transform = `translateY(${(1 - reveal) * 16}px)`;
  }

  return { measure, show };
}
