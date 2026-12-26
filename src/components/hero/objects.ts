import * as THREE from "three";

import { atRest } from "@/components/motion/scroller";
import { acts, rig } from "./acts";
import { type Chase, chase, stepper } from "./chase";
import { ModelLoader } from "./model-loader";
import { breathe, opening, within } from "./opening";
import { clamp, surface } from "./paint";
import { studioMap } from "./studio";
import { smoothEdges } from "./webgl";

/** The height of the menu bar, in pixels. */
const MENU = 64;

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
  // Reading the shader log makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  const scene = new THREE.Scene();
  let studio: ReturnType<typeof studioMap> | null = null;
  const light = () => {
    studio?.dispose();
    studio = studioMap(renderer, { sheen: .5 });
    scene.environment = studio.texture;
  };
  const key = new THREE.DirectionalLight("#e4ebff", 1.7);
  key.position.set(-3, 6, 6);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 40);
  camera.position.z = 10;

  const loader = new ModelLoader();
  const models = new Map<HTMLElement, { model: THREE.Object3D; pose: ReturnType<typeof rig> }>();
  const visible = new Set<HTMLElement>();
  let active: HTMLElement | null = null;
  // The story, the turn and the opening each travel at their own pace, so a long
  // turn never holds the parts back until the object has left the screen.
  const at: Chase = { value: 0, speed: 0 };
  const turned: Chase = { value: 0, speed: 0 };
  const opened: Chase = { value: 0, speed: 0 };
  const pass = stepper();
  let frame = 0;
  let last = 0;
  let top = 0;
  let speed = 0;
  let resting = true;
  // Seconds since the last fast scroll.
  let quiet = Infinity;
  let drawn = false;
  let asked = 0;
  let closed = false;
  let slow = 0;
  let fast = false;

  // 0 as the slot enters from below, 1 as it leaves at the top.
  // A phone's address bar changes only the height, in mid-scroll; the object
  // would jerk if it followed, so touch screens keep the height they started with.
  const touch = window.matchMedia("(pointer: coarse)").matches;
  let [wide, tall] = [innerWidth, innerHeight];
  const crossing = (slot: HTMLElement, ahead = 0) => {
    const box = slot.getBoundingClientRect();
    // The power holds the story back, so an object opens in the middle of the
    // screen, where it is looked at, and not as it comes in at the bottom.
    // The menu covers the top, so the middle of what can be seen lies a little lower.
    return THREE.MathUtils.clamp((tall - box.top + ahead) / (tall - MENU + box.height), 0, 1) ** 1.5;
  };
  /** Where the story of the last object ends, because the page ends there too: facing you, open. */
  const LAST = .64;
  const START = .19;
  const story = (slot: HTMLElement, ahead = 0) => {
    if (slot !== slots.at(-1)) return crossing(slot, ahead);
    const left = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY);
    const here = crossing(slot, Math.min(ahead, left));
    const end = crossing(slot, left);
    // It enters like the others; only from the moment it opens does the page's end set the pace.
    if (here < START) return here;
    return START + (here - START) * (LAST - START) / Math.max(.02, end - START);
  };
  // Quick at the edges and slow in the middle, but always one whole turn.
  const spin = (progress: number) => {
    const x = progress * 2 - 1;
    return Math.PI * (.3 * x + .7 * x ** 3);
  };
  // Opens once the whole object is in view. The scroll asks for it all well below
  // the middle, because the parts still need a moment to travel.
  const parted = (progress: number) => clamp((progress - .21) / .08) * (1 - clamp((progress - .78) / .18));
  /** The slot to draw: the one that fills most of the screen, or else the next to arrive. */
  const pick = () => {
    const room = (slot: HTMLElement) => {
      const box = slot.getBoundingClientRect();
      const seen = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
      return seen > 0 ? seen : seen - Math.max(0, box.top > 0 ? -speed : speed) * .5;
    };
    return [...visible].filter(item => models.has(item)).sort((a, b) => room(b) - room(a))[0];
  };

  function show(slot: HTMLElement) {
    if (active) delete active.dataset.live;
    models.forEach(({ model }, owner) => { model.visible = owner === slot; });
    slot.append(canvas);
    fit(canvas);
    active = slot;
    at.value = story(slot);
    turned.value = spin(at.value);
    opened.value = parted(at.value);
    at.speed = turned.speed = opened.speed = 0;
    top = slot.getBoundingClientRect().top;
    asked = opened.value;
  }

  function draw(now: number) {
    frame = 0;
    // A pause between scrolls says nothing about the speed of the next one.
    const first = resting;
    if (first) speed = 0;
    const slot = pick();
    if (!slot || closed) {
      resting = true;
      return;
    }
    const fresh = slot !== active;
    if (fresh) show(slot);
    const gap = last ? now - last : 0;
    last = now;
    const step = pass(now, !first);
    const place = slot.getBoundingClientRect().top;
    // The first frame has nothing to compare with yet. By time and not by frame, so
    // a slow device notices a fast scroll as soon as a quick one.
    if (!fresh && !first && gap > 0) speed += ((top - place) / gap * 1000 - speed) * (1 - Math.exp(-gap * .04));
    top = place;
    if (Math.abs(speed) < 8) speed = 0;
    // Above a gentle scroll, aim at where the object is about to be, by as much as
    // it takes to get there. Otherwise it would trail behind the page.
    const rush = Math.sign(speed) * Math.max(0, Math.abs(speed) / tall - .3);
    const lead = (time: number, most: number) => tall * THREE.MathUtils.clamp(rush * time, -most, most);
    const target = story(slot);
    const next = story(slot, lead(.16, .35));
    // The parts set off soonest, or the object would be past the middle before they
    // are out, and a frame or two sooner where frames take long. Asked to open, they
    // stay so until it passes or the page comes to rest. The short pause between two
    // turns of the wheel is no rest, or they would shut and open again.
    const soon = story(slot, lead(.42 + Math.min(.6, gap * .003), 2.4));
    const leaving = target > .5 ? speed > 0 : speed < 0;
    quiet = rush ? 0 : quiet + step;
    if (rush > 0 && target < .5) asked = Math.max(asked, parted(Math.min(.5, soon)));
    else if (rush < 0 && target > .5) asked = Math.max(asked, parted(Math.max(.5, soon)));
    else if (parted(target) > asked || ((target > .5 || target < START) && (leaving || quiet > .7))) asked = parted(target);
    // However hard someone scrolls, every pose on the way is drawn.
    const arrived = [
      chase(at, next, .18, step, 1.6),
      chase(turned, spin(next), .2, step, 6),
      chase(opened, asked, .14, step, 2.8 * (1 + .12 * Math.abs(rush))),
    ].every(Boolean) && !speed && !first && (quiet > .7 || asked === parted(target));
    resting = arrived;
    // Get ready out of sight, but draw only what is about to be seen.
    if (!opened.value && (place > innerHeight + 80 || place + slot.clientHeight < -80)) {
      drawn = false;
      if (!arrived) wake();
      return;
    }
    // Frames that keep running late mean this device needs a lighter resolution.
    // Longer gaps are pauses between scrolls, and frames without an object say
    // nothing about what it costs to draw one.
    if (drawn && gap > 1 && gap < 20) fast = true;
    if (drawn && gap < 150) slow = gap > (fast ? 28 : 40) ? slow + 2 : Math.max(0, slow - 1);
    drawn = true;
    const { model, pose } = models.get(slot)!;
    const act = acts[slot.dataset.object!];
    // Parts ease themselves, so this runs evenly; only the camera needs a curve.
    const open = opened.value;
    const back = THREE.MathUtils.smoothstep(open, 0, 1);
    pose({ open, at: at.value });
    model.rotation.y = act.front + turned.value;
    const tilt = act.tilt + act.lean * back;
    const far = act.far + act.away * back;
    camera.position.set(0, far * Math.sin(tilt) - act.lift, far * Math.cos(tilt));
    camera.lookAt(0, -act.lift, 0);
    renderer.render(scene, camera);
    slot.dataset.live = "";
    slot.dataset.turn = turned.value.toFixed(3);
    slot.dataset.open = open.toFixed(3);
    // Keep drawing only until the object has caught up with the scroll.
    if (!arrived) wake();
    // Switch only once the object is still, so the change is never a skip.
    else if (slow > 40 && renderer.getPixelRatio() > 1.25) {
      slow = 0;
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(ratio > 1.5 ? 1.5 : 1.25);
      // Resizing clears the canvas, so draw again before it is shown.
      renderer.render(scene, camera);
    }
  }
  function wake() {
    if (!frame && !closed && visible.size) frame = requestAnimationFrame(draw);
  }
  /** Resizing rebuilds the canvas even at the same size, so only do it when needed. */
  function fit({ clientWidth, clientHeight }: HTMLElement) {
    const { x, y } = renderer.getSize(new THREE.Vector2());
    if (x !== clientWidth || y !== clientHeight) renderer.setSize(clientWidth, clientHeight, false);
  }
  function resize() {
    if (!touch || innerWidth !== wide) [wide, tall] = [innerWidth, innerHeight];
    if (active) fit(canvas);
    wake();
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visible.add(target as HTMLElement);
      else visible.delete(target as HTMLElement);
    });
    wake();
    // Early enough for the parts to be out when a fast scroll brings the object in.
  }, { rootMargin: "240% 0px" });
  // Once the hero is live, work only while the page is still, or when the slot is
  // about to appear. Before that, nothing can be seen to skip.
  const rest = async (slot: HTMLElement) => {
    if (opening.hero) await atRest(() => slot.getBoundingClientRect().top < innerHeight * 1.2);
  };
  const nextFrame = () => new Promise(requestAnimationFrame);
  /** Send a model to the graphics card one part at a time, so no frame is long. */
  async function upload(model: THREE.Object3D, slot: HTMLElement) {
    const parts: THREE.Object3D[] = [];
    model.traverse(part => { if (part instanceof THREE.Mesh) parts.push(part); });
    parts.forEach(part => { part.frustumCulled = false; });
    for (const part of parts) {
      await rest(slot);
      if (opening.hero) await nextFrame();
      if (closed) return;
      const shown = active && models.get(active)?.model;
      if (shown) shown.visible = false;
      model.traverse(child => { child.visible = !(child instanceof THREE.Mesh) || child === part; });
      renderer.render(scene, camera);
      model.visible = false;
      // That cleared the shared canvas, so put back the object on screen.
      if (shown) {
        shown.visible = true;
        renderer.render(scene, camera);
      }
    }
    model.traverse(child => { child.visible = true; });
    model.visible = false;
  }
  async function prepare(slot: HTMLElement) {
    try {
      const name = slot.dataset.object!;
      const file = await fetch(`/models/${name}.glb`);
      if (!file.ok) return;
      const bytes = await file.arrayBuffer();
      await rest(slot);
      const { scene: model } = await loader.parseAsync(bytes, "");
      // A bitmap arrives decoded, unlike an ordinary image.
      const art = acts[name].art ? await new THREE.ImageBitmapLoader().loadAsync(acts[name].art) : null;
      if (closed) return;
      const pose = rig(model, acts[name], art && new THREE.CanvasTexture(art));
      model.visible = false;
      scene.add(model);
      await renderer.compileAsync(model, camera, scene);
      await upload(model, slot);
      if (closed) return;
      models.set(slot, { model, pose });
      observer.observe(slot);
    } catch {
      // The rendered still stays in place.
    }
  }
  const still = slots[0]?.querySelector("img");
  if (still) fit(still);
  // Two stand-ins to build the shaders with, so none is built during the scroll.
  const primer = ["Paint", "Art"].map(kind => {
    const sheet = new THREE.PlaneGeometry(.01, .01);
    sheet.setAttribute("uv1", sheet.attributes.uv);
    sheet.setAttribute("color", new THREE.Float32BufferAttribute(new Array(16).fill(1), 4));
    const one = () => ({ value: 1 });
    return new THREE.Mesh(sheet, surface(kind, false, new THREE.DataTexture(new Uint8Array(4), 1, 1), { level: one(), glow: one(), move: one() }));
  });
  void (async () => {
    // One piece at a time, so the page answers a touch in between.
    await breathe();
    if (closed) return;
    light();
    await breathe();
    if (closed) return;
    scene.add(...primer);
    renderer.render(scene, camera);
    scene.remove(...primer);
    // Nearest first, and one at a time so no single step is long.
    await within(3000, opening.files.done);
    const far = (slot: HTMLElement) => Math.abs(slot.getBoundingClientRect().top);
    for (const slot of [...slots].sort((a, b) => far(a) - far(b))) await prepare(slot);
    opening.objects.open();
  })();
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", resize);
  // Phones may drop the graphics context while the tab is in the background.
  const restore = () => {
    light();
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
    primer.forEach(({ geometry, material }) => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    });
    studio?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
