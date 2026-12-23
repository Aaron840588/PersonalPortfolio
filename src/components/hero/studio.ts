import * as THREE from "three";

/** Reflect a small HDR studio in the metal. It is rendered once and never seen directly. */
export function studioMap(renderer: THREE.WebGLRenderer, { size = 128, sheen = 0 } = {}) {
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

  // Wide, dim cards in front and below give large flat lids a satin finish.
  if (sheen) {
    panel(0, 1.5, 6, 11, 6, 0xb9c8ee, sheen);
    panel(0, -5, 2.5, 13, 7, 0x93a8de, sheen);
  }

  const generator = new THREE.PMREMGenerator(renderer);
  const map = generator.fromScene(room, 0, .1, 20, { size });
  generator.dispose();
  quad.dispose();
  cards.forEach(card => card.dispose());
  return map;
}

/** Strong emission washes amber out to pink, so keep it just under full brightness. */
export function tame(material: THREE.MeshStandardMaterial) {
  if (material.emissiveIntensity > 1) {
    material.emissiveIntensity = .8;
    material.color.multiplyScalar(.12);
  }
}
