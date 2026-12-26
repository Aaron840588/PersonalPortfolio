export type Chase = { value: number; speed: number };

/**
 * Moves a value towards its goal the way a heavy object would: it gathers speed,
 * then settles without overshooting. However far one flick of the wheel jumps,
 * every pose on the way is drawn. `time` is roughly how long it takes to arrive
 * in seconds, and `limit` is the most it may change in a second.
 * This is the critically damped spring from Game Programming Gems 4.
 */
export function chase(item: Chase, goal: number, time: number, step: number, limit = Infinity): boolean {
  // One long step covers less ground than several short ones, which would leave
  // slow devices behind.
  if (step > .04) {
    const parts = Math.ceil(step / .04);
    for (let i = 0; i < parts; i += 1) if (chase(item, goal, time, step / parts, limit)) return true;
    return false;
  }
  const pull = 2 / time;
  const x = pull * step;
  const fade = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
  const reach = limit * time;
  const gap = Math.min(reach, Math.max(-reach, item.value - goal));
  const push = (item.speed + pull * gap) * step;
  const next = item.value - gap + (gap + push) * fade;
  item.speed = (item.speed - pull * push) * fade;
  // Arrived to within half a pixel, or about to pass it.
  if ((goal > item.value) === (next > goal) || (Math.abs(next - goal) < .0015 && Math.abs(item.speed) < .02)) {
    item.speed = 0;
    item.value = goal;
  } else item.value = next;
  return item.value === goal;
}

/**
 * How every part travels: it gathers speed, glides, and settles 2% past its
 * place. Nearly even both ways, so parts neither jump out nor slam shut.
 */
export const settle = (t: number) => t * t * (3 - 2 * t + 6 * t * (1 - t) ** 2);

/**
 * Turns the time of each frame, in milliseconds, into the seconds to move on by.
 * One late frame must not become a leap, but a device that is always slow has to
 * keep real time, or everything would play in slow motion on it. `moving` says
 * that a movement is under way, so a long gap is a slow frame and not a pause.
 */
export function stepper() {
  let before = -Infinity;
  let usual = 1 / 60;
  return (now: number, moving = false) => {
    const gap = (now - before) / 1000;
    before = now;
    // Nothing was drawn for a while, so this is the first frame of a new movement.
    if (gap === Infinity || (gap > .4 && !moving)) return 1 / 60;
    // Someone looked at another tab in the middle of it.
    if (gap > 1) return .05;
    const step = Math.min(gap, Math.max(.05, usual * 1.3));
    usual += (gap - usual) * .5;
    return Math.max(.001, step);
  };
}
