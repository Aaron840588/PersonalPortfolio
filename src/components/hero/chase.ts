export type Chase = { value: number; speed: number };

/**
 * Moves a value towards its goal the way a heavy object would: it gathers speed,
 * then settles without overshooting. However far one flick of the wheel jumps,
 * every pose on the way is drawn. `time` is roughly how long it takes to arrive
 * in seconds, and `limit` is the most it may change in a second.
 * This is the critically damped spring from Game Programming Gems 4.
 */
export function chase(item: Chase, goal: number, time: number, step: number, limit = Infinity) {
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
