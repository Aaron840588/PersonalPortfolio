import * as THREE from "three";

// Reflect a small HDR studio in the housing. The light cards are only
// rendered once, and never appear behind the device.
export function studioMap(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(.035, .046, .075);
  const quad = new THREE.PlaneGeometry(1, 1);
  const cards: THREE.MeshBasicMaterial[] = [];
  function panel(x: number, y: number, z: number, w: number, h: number, color: number, power: number) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(power), toneMapped: false,
    });
    const light = new THREE.Mesh(quad, material);
    light.position.set(x, y, z);
    light.scale.set(w, h, 1);
    light.lookAt(0, 0, 0);
    cards.push(material);
    room.add(light);
  }

  panel(-4, 4, 2, 2.8, 7, 0xf3f6ff, 6);
  panel(4, 2, -3, .7, 9, 0xacc8ff, 12);
  panel(0, 5, -3, 8, 1.8, 0xd1dfff, 3);
  panel(5, -1, 1, 1.2, 5, 0xffdbb3, 4);
  panel(-3, -2, -4, 3, .75, 0xffab62, 4);
  panel(-1, -3, 4, 6, .6, 0xc1d4ff, 3);

  const generator = new THREE.PMREMGenerator(renderer);
  const map = generator.fromScene(room, 0, .1, 20, { size: 128 });
  generator.dispose();
  quad.dispose();
  cards.forEach(card => card.dispose());
  return map;
}

export function finish(source: THREE.MeshStandardMaterial, layer: string, gap: {value: number}, level: {value: number}) {
  const glass = source.name === "Glass";
  const lit = source.name === "Amber" || source.name === "Glow";
  const metal = source.name === "Titanium" || source.name === "Nickel";
  const black = source.name === "Black";
  const material = new THREE.MeshPhysicalMaterial({
    color: source.color,
    metalness: lit ? 0 : black ? .42 : glass ? .45 : .91,
    roughness: glass ? .24 : metal ? .245 : black ? .48 : .34,
    clearcoat: glass ? .84 : 0,
    clearcoatRoughness: .115,
    emissive: source.emissive,
    emissiveIntensity: lit ? (source.name === "Glow" ? 4.2 : 2.6) : 0,
    envMapIntensity: glass ? .68 : 1.15,
  });

  // Local coordinates keep the brushed finish attached to the rotating
  // plates. Simulate bounce and contact shading as their spacing changes.
  material.onBeforeCompile = shader => {
    shader.uniforms.openGap = gap;
    shader.uniforms.level = level;
    shader.uniforms.cover = { value: layer === "People" ? 1 : 0 };
    shader.uniforms.brush = { value: metal || source.name === "Slate" ? 1 : 0 };
    shader.vertexShader = "varying vec3 localP;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nlocalP = position;",
    );
    shader.fragmentShader = `
      varying vec3 localP;
      uniform float openGap, cover, brush, level;
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float along = localP.y + .09 * localP.z;
      float streak = sin(630.*along) * sin(391.*along + localP.x);
      roughnessFactor += .045 * brush * streak * (1.-smoothstep(.003,.014,fwidth(along)));
    `).replace("#include <opaque_fragment>", `
      vec3 amber = vec3(1.,.275,.025);
      float edge = abs(localP.y+.204);
      float contact = smoothstep(.18,.34,localP.y)*(1.-cover)*(1.-openGap);
      outgoingLight *= 1. - .79*contact;
      outgoingLight += amber*.36*exp(-edge*24.)*(1.-openGap);
      if (cover>.5 && localP.y>.20) {
        outgoingLight += amber*.16*exp(-3.8*length(localP.xz));
      }
      if (cover<.5 && localP.y>.22) {
        outgoingLight += amber*.35*exp(-abs(localP.y-.314)*29.);
      }
      // Warm travelling reflection on the chassis as the layers lift.
      float sweep = localP.x + .22*localP.z - mix(-2.4,2.4,openGap);
      outgoingLight += amber * .23 * exp(-3.*sweep*sweep) * (1.-smoothstep(.05,.29,abs(localP.y)));
      outgoingLight *= level;
      #include <opaque_fragment>
    `);
  };
  return material;
}
