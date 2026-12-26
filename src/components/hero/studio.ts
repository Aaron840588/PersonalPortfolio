import * as THREE from "three";

/** Reflect a small HDR studio in the metal. It is rendered once and never seen directly. */
export function studioMap(renderer: THREE.WebGLRenderer, { size = 128, sheen = 0 } = {}) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(.022, .031, .057);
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

  // A broad neutral key keeps white paper legible. The narrow top card
  // reflects along bevels as the lid turns, without another live light.
  panel(-4, 4.5, 2, 4.2, 6, 0xfffaf3, 5.3);
  panel(-1.6, 4.2, .4, 5.2, .52, 0xe7f1ff, 8);
  // Tall strips behind both sides draw a bright line down each outline.
  panel(4, 2, -3, .68, 9, 0xa8cbff, 21);
  panel(-4.4, .5, -3, .86, 9, 0xd6e3ff, 13);
  panel(0, 5, -3, 7, 1.5, 0xd1dfff, 4.5);
  // Warm edge opposite the cool strips separates stacked metal parts.
  panel(4.6, .2, 1.8, .85, 6, 0xffba73, 8);
  panel(-2.5, -1.4, -4, 4.5, .54, 0xffad61, 6);
  panel(-1, -3, 4, 6, .48, 0xc1d4ff, 3.5);

  // Wide, dim cards in front and below give large flat lids a satin finish.
  if (sheen) {
    panel(-1.5, 1.6, 6, 8, 5, 0xd2dbef, sheen);
    panel(0, -5, 2.5, 13, 7, 0x869ed9, sheen * .8);
  }

  const generator = new THREE.PMREMGenerator(renderer);
  const map = generator.fromScene(room, 0, .1, 20, { size });
  generator.dispose();
  quad.dispose();
  cards.forEach(card => card.dispose());
  return map;
}
