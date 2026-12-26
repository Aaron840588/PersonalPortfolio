import * as THREE from "three";

import { floor, type Ground } from "./floor";
import { clamp, stagger, surface } from "./paint";

type Part = {
  object: THREE.Object3D; home: THREE.Vector3;
  level: { value: number }; glow: { value: number }; move: { value: number }; wake: { value: number };
  wave: { value: THREE.Vector3 };
  grit: { value: number }; brush: { value: number };
  scale: number;
};
type Pose = {
  /** 0 is closed, 1 fully apart. */
  open: number;
  /** The slot's own progress: 0 entering at the bottom, 1 leaving at the top. */
  at: number;
};
export type Act = {
  /** The angle that faces the visitor, then the camera's distance, tilt and height. */
  front: number; far: number; tilt: number; lift: number;
  /** How much the camera tilts and backs away once the object is apart. */
  lean: number; away: number;
  art?: string;
  /** Strength of the fine grain, and of the brushed lines. */
  grit?: number; brush?: number;
  /** The ground below: how low it lies, and how far the open object hovers. */
  ground: Ground & { at: number; hover: number };
  /** Drawn first, because these cover the rest. */
  first?: RegExp;
  pose: (part: (name: string) => Part, shot: Pose) => void;
};

const smooth = (from: number, to: number, value: number) => THREE.MathUtils.smoothstep(value, from, to);
const mix = THREE.MathUtils.lerp;

const units = [0, 1, 2, 3];

/** Drawers slide out like stairs, the drives pop forward and the lights come on. */
const server: Act = {
  front: -.55, far: 8.6, tilt: .26, lift: 0, lean: .26, away: 2.7, first: /^(Top|Drives)/, grit: .35, brush: 1,
  ground: { width: 2.36, depth: 1.84, round: .1, reach: 1, at: -1.39, hover: .02 },
  pose(part, { open, at }) {
    const lid = part("Top");
    lid.object.position.y = lid.home.y + .5 * stagger(open, 0);
    lid.object.rotation.z = .1 * stagger(open, 0);
    for (const i of units) {
      const out = stagger(open, .85 - .25 * i);
      const slide = out * (1.2 - .3 * i);
      const lit = smooth(.12 + .05 * i, .42 + .05 * i, at);
      const unit = part(`Unit${i}`);
      unit.object.position.z = unit.home.z + slide;
      unit.wake.value = lit;
      // A brief power-on pulse follows each row as the sled clears its bay.
      const check = smooth(.12, .55, out) * (1 - smooth(.55, .98, out));
      unit.glow.value = .85 + .65 * check;
      unit.level.value = 1 - .21 * (1 - out);
      if (i === 2) continue;
      const drives = part(`Drives${i}`);
      drives.object.position.z = drives.home.z + slide;
      drives.wake.value = lit;
      drives.glow.value = unit.glow.value;
      drives.level.value = .88 + .29 * out;
      drives.wave.value.set(0, 0, .3 / drives.scale);
      drives.move.value = clamp(open * 1.7 - .7 + .1 * i);
    }
  },
};

const BOX = { x: -.66, y: .32, step: .42 };

/** The jaw opens, the pages fan out and the pen ticks off each step. */
const clipboard: Act = {
  front: -.42, far: 8.8, tilt: .14, lift: 0, lean: .04, away: 1.25, art: "/models/clipboard-art.webp", grit: .52, brush: .82,
  ground: { width: 2.1, depth: .5, round: .2, reach: 1, at: -1.62, hover: .3 },
  pose(part, { open, at }) {
    const clip = part("Clip");
    clip.object.rotation.x = -.62 * stagger(open, 0, .6);
    clip.level.value = 1 + .25 * open;
    // The last page travels furthest, so all three can be read.
    [[-.5, -.12, .95, .05], [.42, .12, .52, -.05], [.98, .3, .12, -.13]].forEach(([x, y, z, roll], i) => {
      const { object, home } = part(`Sheet${i}`);
      const out = stagger(open, .15 + .2 * i);
      object.position.set(home.x + x * out, home.y + y * out, home.z + z * out);
      object.rotation.z = roll * out;
      part(`Sheet${i}`).level.value = 1 - i * (.19 - .09 * out);
    });
    const page = part("Sheet0").object;
    const write = smooth(.34, .74, at) * 4;
    const pen = part("Pen").object;
    for (const i of units) {
      const tick = part(`Tick${i}`);
      const done = clamp((write - i - .45) * 2.2);
      const size = done ? Math.max(.001, stagger(done, 0, 0)) : 0;
      tick.object.visible = size > 0;
      tick.object.rotation.copy(page.rotation);
      tick.object.scale.setScalar(size || 1);
      // Ticks are drawn on the first page and travel with it.
      tick.object.position.copy(tick.home).sub(part("Sheet0").home).applyEuler(page.rotation).add(page.position);
    }
    // Hop from box to box, dipping to the paper at each one.
    const step = Math.min(3, Math.floor(write));
    const along = write >= 4 ? 1 : write - step;
    const row = step + smooth(.72, 1, along) * (step < 3 ? 1 : 0);
    const touch = smooth(.12, .4, along) * (1 - smooth(.66, .9, along));
    const active = smooth(.24, .37, at) * (1 - smooth(.76, .88, at));
    // Follow the two ink strokes in tools/objects.py, then lift for the next row.
    const down = smooth(.2, .39, along);
    const up = smooth(.39, .68, along);
    const tip = new THREE.Vector3(
      BOX.x + (-.08 + .06 * down + .11 * up) * touch,
      BOX.y + .12 - BOX.step * row + (.01 - .07 * down + .13 * up) * touch,
      .04 + .3 * (1 - touch),
    ).applyEuler(page.rotation).add(page.position);
    // Resting place: clipped along the right edge of the board.
    pen.position.set(mix(1.02, tip.x, active), mix(-1.0, tip.y, active), mix(.2, tip.z, active) + .5 * Math.sin(active * Math.PI));
    pen.rotation.set((.75 + .08 * touch) * active, 0, mix(.12, -.62, active));
  },
};

/** Caps, speakers and cushions separate along one axis; the microphone swings down. */
const headset: Act = {
  front: -.82, far: 8.2, tilt: .2, lift: .1, lean: .08, away: 1.5, grit: 1.05, brush: .72,
  ground: { width: 2.5, depth: .85, round: .4, reach: .9, at: -1.12, hover: .42 },
  pose(part, { open, at }) {
    for (const [side, sign] of [["L", -1], ["R", 1]] as const) {
      const spread: [string, number, number][] = [["Cap", .6, 0], ["Cup", .2, .25], ["Driver", -.16, .5], ["Cushion", -.46, .75]];
      for (const [name, x, late] of spread) {
        const { object, home } = part(name + side);
        object.position.x = home.x + sign * x * stagger(open, late);
      }
      // Swivel only after the pads clear the drivers. Both return to their seats.
      const clear = smooth(.72, 1, open);
      part("Cushion" + side).object.rotation.y = sign * .22 * clear;
      part("Driver" + side).level.value = .76 + .56 * clear;
      part("Cap" + side).glow.value = mix(.75, 1.2, open);
    }
    const band = part("Band");
    band.object.position.y = band.home.y + .3 * stagger(open, .2);
    const pad = part("Pad");
    pad.object.position.y = pad.home.y - .06 * stagger(open, .35);
    const boom = part("Boom");
    boom.object.position.x = boom.home.x - .62 * stagger(open, 0);
    // Parked upright beside the band, then down in front of the mouth.
    boom.object.rotation.x = -1.75 * (1 - stagger(clamp((at - .16) / .3), 0, 0));
    const waves = part("Waves");
    const talk = smooth(.44, .66, at) * (1 - smooth(.8, .92, at));
    waves.object.visible = talk > .01;
    waves.object.position.x = waves.home.x - .62 * stagger(open, 0);
    waves.wake.value = talk;
    waves.object.scale.setScalar(.75 + .35 * talk);
  },
};

export const acts: Record<string, Act> = { server, clipboard, headset };

/** Give every part of a loaded model its material and remember where it lives. */
export function rig(model: THREE.Object3D, act: Act, art: THREE.Texture | null) {
  if (art) {
    art.flipY = false;
    art.colorSpace = THREE.SRGBColorSpace;
    art.anisotropy = 4;
  }
  const parts = new Map<string, Part>();
  for (const object of model.children) {
    const part: Part = {
      object, home: object.position.clone(), level: { value: 1 }, glow: { value: .9 }, move: { value: 0 }, wake: { value: 1 },
      wave: { value: new THREE.Vector3() }, scale: 1,
      grit: { value: act.grit ?? 0 }, brush: { value: act.brush ?? 0 },
    };
    object.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      // Paper is never brushed, even beside brushed metal.
      const paper = mesh.material.name === "Art";
      const material = surface(mesh.material.name, false, art!, paper ? { ...part, brush: { value: 0 } } : part);
      if (paper) {
        material.metalness = 0;
        material.roughness = .98;
      }
      // Compact meshes are stored scaled, so distances in the shader are too.
      part.scale = mesh.scale.x;
      mesh.material = material;
      mesh.renderOrder = act.first?.test(object.name) ? 0 : 1;
    });
    parts.set(object.name, part);
  }
  const ground = floor(act.ground);
  model.add(ground.mesh);
  const get = (name: string) => parts.get(name)!;
  return (shot: Pose) => {
    const hover = act.ground.hover * THREE.MathUtils.smoothstep(shot.open, 0, 1);
    ground.mesh.position.y = act.ground.at - hover * .5;
    ground.set(.08 + hover);
    act.pose(get, shot);
  };
}
