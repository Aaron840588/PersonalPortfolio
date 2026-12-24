import * as THREE from "three";

import { clamp, type Drive, stagger, surface } from "./paint";

type Layer = "People" | "Process" | "Systems";
export type Shot = Record<Layer, number> & {
  /** 0 is closed up, 1 is fully apart. */
  spread: number;
  turn: number; pitch: number; zoom: number;
  /** Moves the whole laptop up or down. */
  lift: number;
  /** A short ripple through the keys and screen when the page opens. */
  hello: number;
  /** Swaps the made-up dashboard (0) for the real one (1), behind a shut lid where possible. */
  real: number;
  /** 0 follows the pointer, 1 holds the screen square to the camera. */
  face: number;
  /** Phones only: 0 frames the laptop above the headline, 1 fills the story view. */
  stage: number;
};

type Place = { layer: Layer; late: number; apart: Spot } & Record<Layer, Spot>;
/** Height, then distance towards the visitor. */
type Spot = [number, number];

/**
 * Where every part goes: when simply apart, then while each layer is presented.
 * The other parts close ranks so the one being described gets the room.
 * `late` is when it leaves, from 0 (first) to 1 (last).
 * Below the deck the lowest part leaves first, or the others would fall through it.
 */
const parts: Record<string, Place> = {
  Lid: { layer: "People", late: 0, apart: [1.42, -.5], People: [1.02, -.3], Process: [1.32, -1.38], Systems: [1.71, -.86] },
  // Leaves with the lid, or it would pass through it.
  Panel: { layer: "People", late: 0, apart: [1.42, -.5], People: [1.02, -.3], Process: [1.32, -1.38], Systems: [1.71, -.86] },
  Keys: { layer: "Process", late: .22, apart: [.42, 0], People: [-.5, -.1], Process: [.2, .08], Systems: [1.46, -.86] },
  Deck: { layer: "Process", late: .4, apart: [.12, 0], People: [-.62, -.1], Process: [-.06, .06], Systems: [1.46, -.86] },
  Switches: { layer: "Process", late: .4, apart: [.12, 0], People: [-.62, -.1], Process: [-.06, .06], Systems: [1.46, -.86] },
  Cooling: { layer: "Systems", late: .85, apart: [-.22, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.34, -.12] },
  FanL: { layer: "Systems", late: .74, apart: [-.12, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.52, -.12] },
  FanR: { layer: "Systems", late: .8, apart: [-.12, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.52, -.12] },
  Board: { layer: "Systems", late: .62, apart: [-.55, 0], People: [-.94, -.1], Process: [-.68, 0], Systems: [-.16, -.12] },
  Battery: { layer: "Systems", late: .55, apart: [-.68, 0], People: [-.98, -.1], Process: [-.72, 0], Systems: [-.3, .22] },
  Base: { layer: "Systems", late: .4, apart: [-1, 0], People: [-1.1, -.1], Process: [-.8, 0], Systems: [-.86, 0] },
};
const order = ["Panel", "Keys", "Switches", "Deck", "Lid", "FanL", "FanR", "Cooling", "Battery", "Board", "Base"];
/** Hidden while the laptop is closed up. */
const inside = new Set(["Switches", "Cooling", "FanL", "FanR", "Board", "Battery"]);
/** The parts cut from bare aluminium. */
const brushed = new Set(["Lid", "Deck", "Base"]);
// How far the lid leans back: as an open laptop, apart, and in each presentation.
const LEAN = { open: -.3, apart: -.8, People: -.34, Process: -1.16, Systems: 1.54 };
/** Hinge to the middle of the lid. */
const HALF = 1.15;

/** The display makes its own light, so it skips lighting altogether. */
function display(art: THREE.Texture, hub: THREE.Texture, real: { value: number }, drive: Drive) {
  const material = new THREE.MeshBasicMaterial({ map: art });
  material.customProgramCacheKey = () => "laptop-Screen";
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, drive, { hub: { value: hub }, real });
    shader.vertexShader = "uniform float move;\nattribute vec2 uv1;\nvarying float vCard;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vCard = uv1.x;
      transformed.z += move * uv1.x;
      transformed.y -= move * uv1.x * .2;`);
    // The real page is one flat picture, so its floating cards are left out. It
    // skips tone mapping to match the image that takes over from it.
    shader.fragmentShader = "uniform float level;\nuniform float glow;\nuniform sampler2D hub;\nuniform float real;\nvarying float vCard;\n" + shader.fragmentShader
      .replace("#include <map_fragment>", `
        if (real > .5 && vCard > .001) discard;
        vec2 screenUV = vMapUv * vec2(1.6, 2.56);
        diffuseColor *= mix(texture2D(map, vMapUv), texture2D(hub, screenUV), real);
        // Soft diagonal reflection confined to the glass, never the real demo.
        if (real < .5 && vCard < .001) {
          float shine = 1.0 - smoothstep(0.0, .43, abs(screenUV.x + .38 * screenUV.y - .32));
          diffuseColor.rgb += vec3(.016, .025, .042) * shine * shine;
        }`)
      .replace("#include <opaque_fragment>", "outgoingLight *= mix(level * glow, 1.0, real);\n#include <opaque_fragment>")
      .replace("#include <tonemapping_fragment>", "vec3 plain = gl_FragColor.rgb;\n#include <tonemapping_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, plain, real);");
  };
  return material;
}

/** Four fine lines through the screw holes, as in a repair manual. */
function guides() {
  const points = [-1.6, 1.6].flatMap(x => [-1.03, 1.03].flatMap(z => [x, 0, z, x, 1, z]));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const line = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: "#ffb35c", transparent: true, depthWrite: false }));
  line.frustumCulled = false;
  return line;
}

export function buildLaptop(source: THREE.Object3D, art: THREE.Texture, page: THREE.Texture, sharp = 4) {
  const body = source.clone(true);
  const atlas = art.clone();
  atlas.flipY = false;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = sharp;
  const hub = page.clone();
  hub.flipY = false;
  hub.colorSpace = THREE.SRGBColorSpace;
  hub.anisotropy = sharp;
  const real = { value: 0 };
  let screen: THREE.Mesh | undefined;
  const materials: THREE.Material[] = [];
  const pieces = Object.entries(parts).map(([name, plan]) => {
    const object = body.getObjectByName(name)!;
    const level = { value: 1 };
    const move = { value: 0 };
    const glow = { value: 1 };
    const brush = { value: Number(brushed.has(name)) };
    let scale = 1;
    object.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      const kind = part.material.name as string;
      const drive = { level, move, glow, brush };
      const material = kind === "Screen" ? display(atlas, hub, real, drive) : surface(kind, name.startsWith("Fan"), atlas, drive);
      if (kind === "Art" && material instanceof THREE.MeshStandardMaterial) {
        material.metalness = name === "Deck" ? .84 : .22;
        material.roughness = name === "Deck" ? .41 : .46;
      }
      if (kind === "Screen") {
        scale = part.scale.x;
        screen = part;
        part.geometry.computeBoundingBox();
      }
      part.material = material;
      // Nearest first, so whatever they cover is skipped.
      part.renderOrder = order.indexOf(name);
      // Shaders move the keys and cards beyond the box three.js knows about.
      part.frustumCulled = false;
      materials.push(material);
    });
    return { name, plan, object, level, move, glow, scale, home: object.position.clone() };
  });
  const lines = guides();
  body.add(lines);
  const root = new THREE.Group();
  root.add(body);

  function pose(shot: Shot, turn: number, pitch: number) {
    const { spread, hello } = shot;
    real.value = shot.real;
    root.rotation.set(pitch, turn, 0);
    body.position.set(0, -.98 + .9 * spread + shot.lift, .28 * (1 - spread));
    const most = Math.max(shot.People, shot.Process, shot.Systems);
    let deck = 0, base = 0;
    for (const { name, plan, object, level, move, glow, scale, home } of pieces) {
      // Nothing inside the closed case is worth drawing.
      object.visible = spread > 0 || !inside.has(name) || (name === "Switches" && hello > 0);
      const out = stagger(spread, plan.late);
      const focus = shot[plan.layer];
      // Parts answer one after another here too, which keeps the stack lively.
      const people = stagger(shot.People, plan.late, .5);
      const process = stagger(shot.Process, plan.late, .5);
      const systems = stagger(shot.Systems, plan.late, .5);
      const rest = 1 - people - process - systems;
      const y = plan.apart[0] * rest + plan.People[0] * people + plan.Process[0] * process + plan.Systems[0] * systems;
      const z = plan.apart[1] * rest + plan.People[1] * people + plan.Process[1] * process + plan.Systems[1] * systems;
      // The deck shades the internals until the stack opens up.
      const shade = inside.has(name) ? .28 * (1 - clamp(spread)) : 0;
      level.value = 1 + .2 * focus - .44 * (most - focus) - shade;
      if (plan.layer === "People") {
        const apart = LEAN.apart * rest + LEAN.People * people + LEAN.Process * process + LEAN.Systems * systems;
        const lean = LEAN.open + (apart - LEAN.open) * out;
        object.rotation.x = lean;
        // Placed by its middle, so it stays centred however far it leans.
        const [cy, cz] = [y - HALF * Math.cos(lean), z - HALF * Math.sin(lean)];
        // The display slides out along its own face, ahead of the lid.
        const away = name === "Panel" ? .22 * out * (1 - systems) + .3 * people : 0;
        object.position.set(0,
          home.y + (cy - home.y) * out - away * Math.sin(lean),
          home.z + (cz - home.z) * out + away * Math.cos(lean));
        if (name === "Panel") {
          move.value = (.01 + .1 * out * (1 - systems) + .5 * focus + .3 * hello) / scale;
          glow.value = .92 + .1 * focus;
        }
        continue;
      }
      object.position.copy(home);
      object.position.y += y * out;
      object.position.z += z * out;
      if (name === "Base") base = object.position.y;
      if (name === "Deck") deck = object.position.y;
      if (name === "Keys") {
        // Back in their seats before the lid comes down over them.
        move.value = .9 * focus * clamp(1 - 2 * shot.Systems) + .55 * hello;
        glow.value = .92 + .48 * focus + .6 * hello;
      }
      if (name === "Deck" || name === "Switches") glow.value = .7 + .5 * focus + .5 * hello;
      // Slower than one blade per frame, or the fans would seem to flicker.
      if (name === "FanL" || name === "FanR") object.rotation.y = (name === "FanL" ? 1 : -1) * (shot.turn * .6 + shot.Systems * 1.4);
      if (plan.layer === "Systems") glow.value = .7 + .5 * focus;
    }
    const apart = clamp(spread * 2 - 1) * (1 - most);
    lines.visible = apart > .01;
    lines.position.y = base;
    lines.scale.y = Math.max(.001, deck - base);
    (lines.material as THREE.LineBasicMaterial).opacity = .55 * apart;
  }

  /** Where the display sits in the canvas: left, top, right and bottom, each 0 to 1. */
  function frame(camera: THREE.Camera) {
    root.updateMatrixWorld();
    const { min, max } = screen!.geometry.boundingBox!;
    const at = (x: number, y: number) => {
      const point = screen!.localToWorld(new THREE.Vector3(x, y, min.z)).project(camera);
      return [(point.x + 1) / 2, (1 - point.y) / 2];
    };
    return [...at(min.x, max.y), ...at(max.x, min.y)];
  }

  function dispose() {
    materials.forEach(material => material.dispose());
    lines.geometry.dispose();
    (lines.material as THREE.Material).dispose();
    atlas.dispose();
    hub.dispose();
  }
  return { root, pose, frame, dispose };
}
