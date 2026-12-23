import * as THREE from "three";

type Uniform = { value: number };
type Layer = "People" | "Process" | "Systems";
export type Shot = Record<Layer, number> & {
  /** 0 is closed up, 1 is fully apart. */
  spread: number;
  turn: number; pitch: number; zoom: number;
  /** Moves the whole laptop up or down. */
  lift: number;
  /** A short ripple through the keys and screen when the page opens. */
  hello: number;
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
 */
const parts: Record<string, Place> = {
  Lid: { layer: "People", late: 0, apart: [1.42, -.5], People: [1.02, -.3], Process: [1.32, -1.38], Systems: [1.66, -.86] },
  Panel: { layer: "People", late: .1, apart: [1.42, -.5], People: [1.02, -.3], Process: [1.32, -1.38], Systems: [1.66, -.86] },
  Keys: { layer: "Process", late: .22, apart: [.42, 0], People: [-.5, -.1], Process: [.2, .08], Systems: [1.5, -.86] },
  Deck: { layer: "Process", late: .4, apart: [.12, 0], People: [-.62, -.1], Process: [-.06, .06], Systems: [1.46, -.86] },
  Switches: { layer: "Process", late: .4, apart: [.12, 0], People: [-.62, -.1], Process: [-.06, .06], Systems: [1.46, -.86] },
  Cooling: { layer: "Systems", late: .55, apart: [-.22, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.34, -.12] },
  FanL: { layer: "Systems", late: .64, apart: [-.12, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.52, -.12] },
  FanR: { layer: "Systems", late: .72, apart: [-.12, 0], People: [-.84, -.1], Process: [-.62, 0], Systems: [.52, -.12] },
  Board: { layer: "Systems", late: .82, apart: [-.55, 0], People: [-.94, -.1], Process: [-.68, 0], Systems: [-.16, -.12] },
  Battery: { layer: "Systems", late: .9, apart: [-.68, 0], People: [-.98, -.1], Process: [-.72, 0], Systems: [-.3, .22] },
  Base: { layer: "Systems", late: 1, apart: [-1, 0], People: [-1.1, -.1], Process: [-.8, 0], Systems: [-.86, 0] },
};
const order = ["Panel", "Keys", "Switches", "Deck", "Lid", "FanL", "FanR", "Cooling", "Battery", "Board", "Base"];
/** Hidden while the laptop is closed up. */
const inside = new Set(["Switches", "Cooling", "FanL", "FanR", "Board", "Battery"]);
const layers = ["People", "Process", "Systems"] as const;
// How far the lid leans back: as an open laptop, apart, and in each presentation.
const LEAN = { open: -.3, apart: -.8, People: -.34, Process: -1.16, Systems: 1.54 };
/** Hinge to the middle of the lid. */
const HALF = 1.15;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Overshoots a little, so parts pop rather than slide. */
const pop = (t: number) => 1 + 2.5 * (t - 1) ** 3 + 1.5 * (t - 1) ** 2;
/** Each part's own share of the shared movement. */
const turnOf = (progress: number, late: number, overlap = 1.1) => pop(clamp(progress * (1 + overlap) - late * overlap));

type Drive = { level: Uniform; move: Uniform; glow: Uniform };
const SHARED = "varying vec2 vPaint;\nvarying vec2 vExtra;\nuniform float move;\n";

/** The display makes its own light, so it skips lighting altogether. */
function display(art: THREE.Texture, drive: Drive) {
  const material = new THREE.MeshBasicMaterial({ map: art });
  material.customProgramCacheKey = () => "laptop-Screen";
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, drive);
    shader.vertexShader = "uniform float move;\nattribute vec2 uv1;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      transformed.z += move * uv1.x;
      transformed.y -= move * uv1.x * .2;`);
    shader.fragmentShader = "uniform float level;\nuniform float glow;\n" + shader.fragmentShader
      .replace("#include <opaque_fragment>", "outgoingLight *= level * glow;\n#include <opaque_fragment>");
  };
  return material;
}

/**
 * Plain parts carry colour, metal, roughness and glow on their vertices, so a
 * part is one draw call. The square undoes the encoding from tools/laptop.py.
 */
function surface(kind: string, thin: boolean, art: THREE.Texture, drive: Drive) {
  const material = new THREE.MeshStandardMaterial();
  if (kind === "Paint") {
    material.vertexColors = true;
    if (thin) material.side = THREE.DoubleSide;
  } else if (kind === "Art") {
    material.map = art;
  } else {
    material.emissiveMap = art;
    material.emissive.set("#fff");
    material.color.setRGB(.02, .024, .034);
    material.roughness = .46;
  }
  material.customProgramCacheKey = () => `laptop-${kind}`;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, drive);
    shader.vertexShader = SHARED + "#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vPaint = uv;
      vExtra = uv1;
      ${kind === "Keys" ? `float t = clamp(abs(move) * 2.0 - uv1.y, 0.0, 1.0) - 1.0;
      transformed.y += .16 * (1.0 + 2.9 * t * t * t + 1.9 * t * t);` : ""}`);
    let code = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= level;\n#include <opaque_fragment>");
    if (kind === "Paint") {
      code = code
        .replace("#include <color_fragment>", "diffuseColor.rgb = vColor.rgb * vColor.rgb * (1.0 - .85 * vExtra.x);")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPaint.y;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPaint.x;")
        // Black glass would mirror the lamps as a flat grey, so calm it down.
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nif (vPaint.y < .1) { reflectedLight.indirectSpecular *= .3; reflectedLight.directSpecular *= .4; }")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * vColor.rgb * vExtra.x * glow;");
    } else if (kind === "Keys") {
      code = code.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= glow;");
    }
    shader.fragmentShader = "uniform float level;\nuniform float glow;\n" + SHARED + code;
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

export function buildLaptop(source: THREE.Object3D, art: THREE.Texture, sharp = 4) {
  const body = source.clone(true);
  const atlas = art.clone();
  atlas.flipY = false;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = sharp;
  const materials: THREE.Material[] = [];
  const pieces = Object.entries(parts).map(([name, plan]) => {
    const object = body.getObjectByName(name)!;
    const level = { value: 1 };
    const move = { value: 0 };
    const glow = { value: 1 };
    let scale = 1;
    object.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      const kind = part.material.name as string;
      const drive = { level, move, glow };
      const material = kind === "Screen" ? display(atlas, drive) : surface(kind, name.startsWith("Fan"), atlas, drive);
      if (kind === "Art" && material instanceof THREE.MeshStandardMaterial) {
        material.metalness = name === "Deck" ? .92 : .15;
        material.roughness = name === "Deck" ? .35 : .5;
      }
      if (kind === "Screen") scale = part.scale.x;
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
    root.rotation.set(pitch, turn, 0);
    body.position.set(0, -.98 + .9 * spread + shot.lift, .28 * (1 - spread));
    const most = Math.max(...layers.map(name => shot[name]));
    const heights: Record<string, number> = {};
    for (const { name, plan, object, level, move, glow, scale, home } of pieces) {
      // Nothing inside the closed case is worth drawing.
      object.visible = spread > 0 || !inside.has(name) || (name === "Switches" && hello > 0);
      const out = turnOf(spread, plan.late);
      const focus = shot[plan.layer];
      // Parts answer one after another here too, which keeps the stack lively.
      const share = layers.map(layer => turnOf(shot[layer], plan.late, .5));
      const rest = 1 - share[0] - share[1] - share[2];
      const [y, z] = [0, 1].map(axis => plan.apart[axis] * rest
        + layers.reduce((sum, layer, i) => sum + plan[layer][axis] * share[i], 0));
      level.value = 1 + .12 * focus - .5 * (most - focus);
      if (plan.layer === "People") {
        const apart = LEAN.apart * rest + layers.reduce((sum, layer, i) => sum + LEAN[layer] * share[i], 0);
        const lean = LEAN.open + (apart - LEAN.open) * out;
        object.rotation.x = lean;
        // Placed by its middle, so it stays centred however far it leans.
        const [cy, cz] = [y - HALF * Math.cos(lean), z - HALF * Math.sin(lean)];
        // The display slides out along its own face, ahead of the lid.
        const away = name === "Panel" ? .22 * out * (1 - share[2]) + .3 * share[0] : 0;
        object.position.set(0,
          home.y + (cy - home.y) * out - away * Math.sin(lean),
          home.z + (cz - home.z) * out + away * Math.cos(lean));
        if (name === "Panel") {
          move.value = (.01 + .1 * out * (1 - share[2]) + .5 * focus + .3 * hello) / scale;
          glow.value = .92 + .1 * focus;
        }
        continue;
      }
      object.position.copy(home);
      object.position.y += y * out;
      object.position.z += z * out;
      heights[name] = object.position.y;
      if (name === "Keys") {
        move.value = .9 * focus + .55 * hello;
        glow.value = .8 + .6 * focus + .8 * hello;
      }
      if (name === "Deck" || name === "Switches") glow.value = .7 + .5 * focus + .5 * hello;
      if (name === "FanL" || name === "FanR") object.rotation.y = (name === "FanL" ? 1 : -1) * (shot.turn * 4 + focus * 4);
      if (plan.layer === "Systems") glow.value = .7 + .5 * focus;
    }
    const apart = clamp(spread * 2 - 1) * (1 - most);
    lines.visible = apart > .01;
    lines.position.y = heights.Base;
    lines.scale.y = Math.max(.001, heights.Deck - heights.Base);
    (lines.material as THREE.LineBasicMaterial).opacity = .55 * apart;
  }

  function dispose() {
    materials.forEach(material => material.dispose());
    lines.geometry.dispose();
    (lines.material as THREE.Material).dispose();
    atlas.dispose();
  }
  return { root, pose, dispose };
}
