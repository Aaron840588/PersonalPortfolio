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
};

/**
 * The studio is treated as close by: reflections slide across a flat panel, so
 * it grades from light to dark instead of filling with one flat tone.
 */
const NEAR = THREE.ShaderChunk.lights_fragment_maps.replace(
  "getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )",
  "getIBLRadiance( geometryViewDir, normalize( geometryNormal - vec3( vViewPosition.xy * near, 0.0 ) ), material.roughness )",
);

const SHARED = "varying vec2 vPaint;\nvarying vec2 vExtra;\nuniform float move;\n";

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
    Object.assign(shader.uniforms, { wake: { value: 1 }, wave: { value: new THREE.Vector3() }, ...drive });
    shader.vertexShader = "uniform vec3 wave;\n" + SHARED + "#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vPaint = uv;
      vExtra = uv1;
      ${kind === "Keys" ? `float t = smoothstep(0.0, 1.0, abs(move) * 2.0 - uv1.y) - 1.0;
      transformed.y += .16 * (1.0 + 2.45 * t * t * t + 1.45 * t * t);` : ""}
      ${kind === "Paint" ? `float w = smoothstep(0.0, 1.0, move * 2.0 - uv1.y) - 1.0;
      transformed += wave * (1.0 + 2.5 * w * w * w + 1.5 * w * w);` : ""}`);
    let code = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= level;\n#include <opaque_fragment>");
    if (kind === "Paint") {
      code = code
        .replace("#include <color_fragment>", "diffuseColor.rgb = vColor.rgb * vColor.rgb * (1.0 - .85 * vExtra.x);")
        .replace("#include <lights_fragment_maps>", "float near = vPaint.y < .1 ? 0.0 : .15;\n" + NEAR)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPaint.y;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPaint.x;")
        // Black glass would mirror the lamps as a flat grey, so calm it down.
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nif (vPaint.y < .1) { reflectedLight.indirectSpecular *= .3; reflectedLight.directSpecular *= .4; }")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * vColor.rgb * vExtra.x * glow * clamp((wake * 1.2 - vExtra.y) * 6.0, 0.0, 1.0);");
    } else if (kind === "Art") {
      code = code.replace("#include <lights_fragment_maps>", "float near = .15;\n" + NEAR);
    } else if (kind === "Keys") {
      code = code.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= glow;");
    }
    shader.fragmentShader = "uniform float level;\nuniform float glow;\nuniform float wake;\n" + SHARED + code;
  };
  return material;
}

