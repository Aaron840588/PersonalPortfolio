import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { studioMap, tame } from "./studio";
import { smoothEdges } from "./webgl";

// The turn that faces the visitor, and the camera's distance and tilt.
const views: Record<string, { front: number; far: number; tilt: number; lift: number }> = {
  server: { front: -.55, far: 8.4, tilt: .26, lift: 0 },
  clipboard: { front: -.42, far: 8.8, tilt: .16, lift: 0 },
  headset: { front: -.6, far: 8.2, tilt: .2, lift: .1 },
};

/**
 * One small WebGL canvas shared by every section object. It moves to whichever
 * slot is on screen and turns that object once around as the slot crosses.
 */
export function turnObjects(slots: HTMLElement[]) {
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: smoothEdges(), alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const studio = studioMap(renderer);
  scene.environment = studio.texture;
  scene.environmentIntensity = .85;
  const key = new THREE.DirectionalLight("#e4ebff", 1);
  key.position.set(-4, 7, 4);
  const rim = new THREE.DirectionalLight("#ffcc91", 2);
  rim.position.set(4, 2, -4);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 40);

  const loader = new GLTFLoader();
  const models = new Map<HTMLElement, THREE.Object3D>();
  const visible = new Set<HTMLElement>();
  let active: HTMLElement | null = null;
  let angle = 0;
  let frame = 0;
  let last = 0;
  let closed = false;

  // 0 as the slot enters from below, 1 as it leaves at the top.
  const crossing = (slot: HTMLElement) => {
    const box = slot.getBoundingClientRect();
    return THREE.MathUtils.clamp((innerHeight - box.top) / (innerHeight + box.height), 0, 1);
  };
  const aim = (slot: HTMLElement) =>
    views[slot.dataset.object!].front + (crossing(slot) - .5) * 2 * Math.PI;

  function show(slot: HTMLElement) {
    if (active) delete active.dataset.live;
    models.forEach((model, owner) => { model.visible = owner === slot; });
    const { far, tilt, lift } = views[slot.dataset.object!];
    camera.position.set(0, far * Math.sin(tilt) - lift, far * Math.cos(tilt));
    camera.lookAt(0, -lift, 0);
    slot.append(canvas);
    renderer.setSize(slot.clientWidth, slot.clientHeight, false);
    active = slot;
    angle = aim(slot);
  }

  function draw(now: number) {
    frame = 0;
    const slot = [...visible].find(item => models.has(item));
    if (!slot || closed) return;
    if (slot !== active) show(slot);
    const step = last && now - last < 100 ? (now - last) / 1000 : 1 / 60;
    last = now;
    const target = aim(slot);
    angle += (target - angle) * (1 - Math.exp(-step * 14));
    models.get(slot)!.rotation.y = angle;
    renderer.render(scene, camera);
    slot.dataset.live = "";
    slot.dataset.turn = angle.toFixed(3);
    // Keep drawing only until the object has caught up with the scroll.
    if (Math.abs(target - angle) > .0008) wake();
  }
  function wake() {
    if (!frame && !closed && visible.size) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (active) renderer.setSize(active.clientWidth, active.clientHeight, false);
    wake();
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visible.add(target as HTMLElement);
      else visible.delete(target as HTMLElement);
    });
    wake();
  }, { rootMargin: "80px" });
  slots.forEach(async slot => {
    try {
      const { scene: model } = await loader.loadAsync(`/models/${slot.dataset.object}.glb`);
      if (closed) return;
      model.traverse(part => {
        if (part instanceof THREE.Mesh) tame(part.material);
      });
      scene.add(model);
      // Compile ahead of time so the first look never stutters.
      await renderer.compileAsync(model, camera, scene);
      model.visible = false;
      models.set(slot, model);
      observer.observe(slot);
    } catch {
      // The rendered still stays in place.
    }
  });
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", resize);

  return () => {
    closed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", resize);
    slots.forEach(slot => { delete slot.dataset.live; });
    models.forEach(model => model.traverse(part => {
      if (part instanceof THREE.Mesh) {
        part.geometry.dispose();
        part.material.dispose();
      }
    }));
    studio.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
