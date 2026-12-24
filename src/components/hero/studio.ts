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

  panel(-4, 4, 2, 3.6, 7, 0xfff8f1, 5);
  // Tall strips behind both sides draw a bright line down each outline.
  panel(4, 2, -3, .9, 10, 0xbcd2ff, 20);
  panel(-4.4, .5, -3, .7, 10, 0xd6e3ff, 16);
  panel(0, 5, -3, 8, 1.2, 0xd1dfff, 4);
  // Warm edge opposite the cool strips separates stacked metal parts.
  panel(5, -.5, 1, 1.3, 5.5, 0xffd2a4, 4.5);
  panel(-3, -2, -4, 3, .75, 0xffab62, 4);
  panel(-1, -3, 4, 6, .6, 0xc1d4ff, 3);

  // Wide, dim cards in front and below give large flat lids a satin finish.
  if (sheen) {
    panel(0, 1.5, 6, 11, 6, 0xd2dbef, sheen);
    panel(0, -5, 2.5, 13, 7, 0x93a8de, sheen);
  }

  const generator = new THREE.PMREMGenerator(renderer);
  const map = generator.fromScene(room, 0, .1, 20, { size });
  generator.dispose();
  quad.dispose();
  cards.forEach(card => card.dispose());
  return map;
}
