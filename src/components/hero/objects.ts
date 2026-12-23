import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { atRest } from "@/components/motion/scroller";
import { acts, rig } from "./acts";
import { studioMap } from "./studio";
import { smoothEdges } from "./webgl";

/**
 * One small WebGL canvas shared by every section object. It moves to whichever
 * slot is on screen. As the slot crosses, its object turns once around and comes
 * apart in the middle of the screen.
 */
export function turnObjects(slots: HTMLElement[]) {
  const canvas = document.createElement("canvas");
  const smooth = smoothEdges();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: smooth, alpha: true });
  // Without a graphics card, start at the lighter resolution.
  renderer.setPixelRatio(Math.min(smooth ? 2 : 1.25, devicePixelRatio));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  let studio = studioMap(renderer, { sheen: .5 });
  scene.environment = studio.texture;
  const key = new THREE.DirectionalLight("#e4ebff", 1.7);
  key.position.set(-3, 6, 6);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 40);
  camera.position.z = 10;

  const loader = new GLTFLoader();
  const models = new Map<HTMLElement, { model: THREE.Object3D; pose: ReturnType<typeof rig> }>();
  const visible = new Set<HTMLElement>();
  let active: HTMLElement | null = null;
  let at = 0;
  let frame = 0;
  let last = 0;
  let closed = false;
  let slow = 0;

  // 0 as the slot enters from below, 1 as it leaves at the top.
  const crossing = (slot: HTMLElement) => {
    const box = slot.getBoundingClientRect();
    return THREE.MathUtils.clamp((innerHeight - box.top) / (innerHeight + box.height), 0, 1);
  };
  // Quick at the edges and slow in the middle, but always one whole turn.
  const spin = (progress: number) => {
    const x = progress * 2 - 1;
    return Math.PI * (.3 * x + .7 * x ** 3);
  };

  function show(slot: HTMLElement) {
    if (active) delete active.dataset.live;
    models.forEach(({ model }, owner) => { model.visible = owner === slot; });
    slot.append(canvas);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    active = slot;
    at = crossing(slot);
  }

  function draw(now: number) {
    frame = 0;
    const slot = [...visible].find(item => models.has(item));
    if (!slot || closed) return;
    if (slot !== active) show(slot);
    const step = last && now - last < 100 ? (now - last) / 1000 : 1 / 60;
    // Frames that keep running late mean this device needs a lighter resolution.
    // Longer gaps are pauses between scrolls.
    const late = last ? now - last : 0;
    if (late < 150) slow = late > 36 ? slow + 1 : Math.max(0, slow - 1);
    last = now;
    const target = crossing(slot);
    at += (target - at) * (1 - Math.exp(-step * 14));
    const { model, pose } = models.get(slot)!;
    const act = acts[slot.dataset.object!];
    const open = THREE.MathUtils.smoothstep(at, .2, .5) * (1 - THREE.MathUtils.smoothstep(at, .72, .93));
    pose({ open, at });
    model.rotation.y = act.front + spin(at);
    const tilt = act.tilt + act.lean * open;
    const far = act.far + act.away * open;
    camera.position.set(0, far * Math.sin(tilt) - act.lift, far * Math.cos(tilt));
    camera.lookAt(0, -act.lift, 0);
    renderer.render(scene, camera);
    slot.dataset.live = "";
    slot.dataset.turn = spin(at).toFixed(3);
    slot.dataset.open = open.toFixed(3);
    // Keep drawing only until the object has caught up with the scroll.
    if (Math.abs(target - at) > .0002) wake();
    // Switch only once the object is still, so the change is never a skip.
    else if (slow > 10 && renderer.getPixelRatio() > 1) {
      slow = 0;
      renderer.setPixelRatio(renderer.getPixelRatio() > 1.5 ? 1.5 : 1);
      wake();
    }
  }
  function wake() {
    if (!frame && !closed && visible.size) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (active) renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    wake();
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visible.add(target as HTMLElement);
      else visible.delete(target as HTMLElement);
    });
    wake();
  }, { rootMargin: "80px" });
  const rest = (slot: HTMLElement) => atRest(() => {
    const { top, bottom } = slot.getBoundingClientRect();
    return top < innerHeight * 1.2 && bottom > 0;
  });
  async function prepare(slot: HTMLElement) {
    try {
      const name = slot.dataset.object!;
      const [{ scene: model }, art] = await Promise.all([
        loader.loadAsync(`/models/${name}.glb`),
        acts[name].art ? new THREE.TextureLoader().loadAsync(acts[name].art) : null,
      ]);
      await rest(slot);
      if (closed) return;
      const pose = rig(model, acts[name], art);
      model.visible = false;
      scene.add(model);
      await renderer.compileAsync(model, camera, scene);
      await rest(slot);
      if (closed) return;
      // One hidden frame sends every part to the graphics card ahead of time.
      if (!active) {
        model.visible = true;
        pose({ open: .5, at: .5 });
        renderer.render(scene, camera);
        model.visible = false;
      }
      models.set(slot, { model, pose });
      observer.observe(slot);
    } catch {
      // The rendered still stays in place.
    }
  }
  void (async () => {
    // Nearest first, and one at a time so no single step is long.
    const far = (slot: HTMLElement) => Math.abs(slot.getBoundingClientRect().top);
    for (const slot of [...slots].sort((a, b) => far(a) - far(b))) await prepare(slot);
  })();
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", resize);
  // Phones may drop the graphics context while the tab is in the background.
  const restore = () => {
    studio.dispose();
    studio = studioMap(renderer, { sheen: .5 });
    scene.environment = studio.texture;
    wake();
  };
  canvas.addEventListener("webglcontextrestored", restore);

  return () => {
    closed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", resize);
    canvas.removeEventListener("webglcontextrestored", restore);
    slots.forEach(slot => { delete slot.dataset.live; });
    models.forEach(({ model }) => model.traverse(part => {
      if (part instanceof THREE.Mesh) {
        part.geometry.dispose();
        part.material.map?.dispose();
        part.material.dispose();
      }
    }));
    studio.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
