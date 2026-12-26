import * as THREE from "three";

/** The object's outline from above, and how far the light spreads around it. */
export type Ground = { width: number; depth: number; round?: number; reach?: number };

/**
 * The ground under an object: a pool of studio light with the object's soft
 * shadow in it. On a page this dark a shadow alone could not be seen. It is one
 * flat sheet worked out per pixel, so it needs no second pass and no texture.
 */
export function floor({ width, depth, round = .2, reach = 1.5 }: Ground) {
  const uniforms = {
    extent: { value: new THREE.Vector2(width / 2, depth / 2) },
    corner: { value: round },
    /** How far the object hovers above the ground: 0 stands on it. */
    height: { value: 0 },
    power: { value: 1 },
    reach: { value: reach },
    size: { value: new THREE.Vector2(1, 1) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 spot;
      void main() {
        spot = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec2 extent;
      uniform vec2 size;
      uniform float corner;
      uniform float height;
      uniform float power;
      uniform float reach;
      varying vec2 spot;
      float box(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }
      void main() {
        // The key light stands to the left, so the shadow falls to the right and a little behind.
        vec2 p = spot - vec2(.32, -.19) * height;
        float soft = .095 + .68 * height;
        float distanceToEdge = box(p, extent, corner);
        float near = 1.0 - smoothstep(-soft, soft, distanceToEdge);
        // A wide, faint shade around the dark one, as from a large lamp.
        float wide = 1.0 - smoothstep(-.14, .76 + height, distanceToEdge);
        float dark = clamp((.92 - .46 * height) * near + (.43 - .2 * height) * wide, 0.0, 1.0);
        vec2 q = (spot + vec2(.12, -.05)) / (extent + reach);
        float pool = max(0.0, 1.0 - dot(q, q));
        pool *= pool;
        // Gone before the edge of the picture, which would cut it off.
        vec2 at = gl_FragCoord.xy / size;
        vec2 rim = smoothstep(vec2(0.0), vec2(.16, .1), min(at, 1.0 - at));
        float fade = rim.x * rim.y * power;
        // A speck of noise keeps the slow gradient free of bands.
        float speck = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
        vec3 light = vec3(.14, .202, .33) * pool * (1.0 - dark) * fade;
        float shade = .88 * dark * min(1.0, pool * 2.6) * fade;
        light = max(vec3(0.0), light + speck * .012 * pool * fade);
        gl_FragColor = vec4(light, max(shade, max(light.r, max(light.g, light.b))));
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const geometry = new THREE.PlaneGeometry(width + 2 * reach, depth + 2 * reach).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  // After every solid part, so whatever they cover is skipped.
  mesh.renderOrder = 50;
  mesh.onBeforeRender = renderer => { renderer.getDrawingBufferSize(uniforms.size.value); };
  return {
    mesh,
    /** `hover` is the gap below the object, `power` fades the whole ground. */
    set(hover: number, power = 1) {
      uniforms.height.value = hover;
      uniforms.power.value = power;
      mesh.visible = power > .01;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
