import * as THREE from "three";

export type Uniform = { value: number };
export type Drive = {
  /** Brightness of the whole part, and of its lights alone. */
  level: Uniform; glow: Uniform;
  /** Drives the keys, the screen's cards or a wave of pieces. */
  move: Uniform;
  /** 0 to 1 switches a part's lights on one after another. */
  wake?: Uniform;
  /** Where the pieces of this part travel, each after its own delay. */
  wave?: { value: THREE.Vector3 };
  /** 1 gives bare metal fine brushed lines; down to .5 they get broader, for smaller objects. */
  brush?: Uniform;
  /** Strength of the fine grain on foam, paper and powder-coated metal. */
  grit?: Uniform;
};

/**
 * The studio is treated as close by: reflections slide across a flat panel, so
 * it grades from light to dark instead of filling with one flat tone.
 */
const NEAR = THREE.ShaderChunk.lights_fragment_maps.replace(
  "getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )",
  "getIBLRadiance( geometryViewDir, normalize( geometryNormal - vec3( vViewPosition.xy * near, 0.0 ) ), material.roughness )",
);

const SHARED = "varying vec2 vPaint;\nvarying vec2 vExtra;\nvarying vec3 vGrain;\nvarying vec3 vAcross;\nuniform float move;\n";

/**
 * Lines brushed from left to right, worked out per pixel so they cost no
 * download. Each set fades away before it gets finer than the pixels, or the
 * metal would shimmer as it turns.
 */
const BRUSH = `
uniform float brush;
uniform float grit;
// No sine: phones round it differently from one pixel to the next.
float speck(vec2 p) {
  vec3 q = fract(p.xyx * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float strokes(float fine) {
  vec2 p = vec2(vGrain.x * fine * .012, (vGrain.y + vGrain.z) * fine);
  float seen = 1.0 - smoothstep(.4, 1.0, fwidth(p.y));
  if (seen <= 0.0) return 0.0;
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return seen * (mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + vec2(1, 1)), f.x), f.y) - .5);
}
float pits(float fine) {
  vec3 p = vGrain * fine;
  float seen = 1.0 - smoothstep(.35, .9, length(fwidth(p)));
  if (seen <= 0.0) return 0.0;
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 a = i.xy + i.z * vec2(37.0, 17.0), b = a + vec2(37.0, 17.0);
  float near = mix(mix(speck(a), speck(a + vec2(1, 0)), f.x), mix(speck(a + vec2(0, 1)), speck(a + vec2(1, 1)), f.x), f.y);
  float far = mix(mix(speck(b), speck(b + vec2(1, 0)), f.x), mix(speck(b + vec2(0, 1)), speck(b + vec2(1, 1)), f.x), f.y);
  return seen * (mix(near, far, f.z) - .5);
}
`;
const BRUSHED = (where: string) => `
float line = brush > .5 && ${where} ? .5 * strokes(44.0 * brush) + strokes(92.0 * brush) : 0.0;
diffuseColor.rgb *= 1.0 + .2 * line;`;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Overshoots a little, so parts pop rather than slide. */
export const pop = (t: number) => 1 + 2.5 * (t - 1) ** 3 + 1.5 * (t - 1) ** 2;
/** Each part's own share of a shared movement: late 0 leaves first, 1 last. */
export const stagger = (progress: number, late: number, overlap = 1.1) => {
  const t = clamp(progress * (1 + overlap) - late * overlap);
  // Ease in as well: a part that jumps off its seat reads as a skipped frame.
  return pop(t * t * (3 - 2 * t));
};

/**
 * Plain parts carry colour, metal, roughness and glow on their vertices, so a
 * part is one draw call. The square undoes the encoding from tools/kit.py.
 */
export function surface(kind: string, thin: boolean, art: THREE.Texture, drive: Drive) {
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
    material.roughness = .68;
  }
  material.customProgramCacheKey = () => `laptop-${kind}`;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { wake: { value: 1 }, brush: { value: 0 }, grit: { value: 0 }, wave: { value: new THREE.Vector3() }, ...drive });
    shader.vertexShader = "uniform vec3 wave;\n" + SHARED + "#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vPaint = uv;
      vExtra = uv1;
      float size = length(modelMatrix[0].xyz);
      vGrain = size * position;
      // The direction across the lines, lying in the surface.
      vAcross = size * normalMatrix * cross(objectNormal, vec3(1.0, 0.0, 0.0));
      ${kind === "Keys" ? `float t = smoothstep(0.0, 1.0, abs(move) * 2.0 - uv1.y) - 1.0;
      transformed.y += .16 * (1.0 + 2.45 * t * t * t + 1.45 * t * t);` : ""}
      ${kind === "Paint" ? `float w = smoothstep(0.0, 1.0, move * 2.0 - uv1.y) - 1.0;
      transformed += wave * (1.0 + 2.5 * w * w * w + 1.5 * w * w);` : ""}`);
    let code = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= level;\n#include <opaque_fragment>");
    if (kind === "Paint") {
      code = code
        .replace("#include <color_fragment>", "diffuseColor.rgb = vColor.rgb * vColor.rgb * (1.0 - .85 * vExtra.x);" + BRUSHED("vPaint.x > .93 && vPaint.y > .28") + `
          // Rough parts are foam, cloth or paper; the rest of the bare metal is powder coated.
          float pit = grit > 0.0 && (vPaint.y > .7 || (vPaint.x > .85 && vPaint.x < .93)) ? grit * pits(70.0) : 0.0;
          diffuseColor.rgb *= 1.0 + .5 * pit;`)
        .replace("#include <normal_fragment_maps>", "normal = normalize(normal + vAcross * line * .036);")
        .replace("#include <lights_fragment_maps>", "float near = vPaint.y < .1 ? 0.0 : .15;\n" + NEAR)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPaint.y + .1 * line + .15 * pit;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPaint.x;")
        // Black glass would mirror the lamps as a flat grey, so calm it down.
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nif (vPaint.y < .1) { reflectedLight.indirectSpecular *= .3; reflectedLight.directSpecular *= .4; }")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * vColor.rgb * vExtra.x * glow * clamp((wake * 1.2 - vExtra.y) * 6.0, 0.0, 1.0);");
    } else if (kind === "Art") {
      code = code
        .replace("#include <color_fragment>", BRUSHED("true") + `
          // Paper: soft fibres with a finer tooth between them, and the shade of the sheet in front.
          if (grit > 0.0) diffuseColor.rgb *= (1.0 + grit * (.06 * pits(34.0) + .24 * pits(90.0))) * (1.0 - vExtra.x);`)
        .replace("#include <normal_fragment_maps>", "normal = normalize(normal + vAcross * line * .036);")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness + .1 * line;")
        .replace("#include <lights_fragment_maps>", "float near = .15;\n" + NEAR);
    } else if (kind === "Keys") {
      code = code.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= glow;");
    }
    shader.fragmentShader = "uniform float level;\nuniform float glow;\nuniform float wake;\n" + SHARED + (kind === "Keys" ? "" : BRUSH) + code;
  };
  return material;
}

