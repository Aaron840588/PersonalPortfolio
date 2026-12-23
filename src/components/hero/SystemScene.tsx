"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { scroller } from "@/components/motion/scroller";
import { drawLight } from "./AmberLight";
import { dimmable, studioMap } from "./studio";

gsap.registerPlugin(ScrollTrigger);

// Facing the headline; the scroll ends one full turn later.
const TURN = -.5;
const layers = ["People", "Process", "Systems"] as const;

type Shot = {
  spread: number; turn: number; pitch: number; zoom: number;
  // How far each layer is presented to the visitor.
  People: number; Process: number; Systems: number;
};
type SceneProps = { onDrawn: (value: boolean) => void };
type DeviceProps = SceneProps & { shot: RefObject<Shot>; onReady: (draw: () => void) => void };

/** Screen, keyboard and circuit board, each with its own brightness. */
function assemble(source: THREE.Object3D, screen: THREE.Texture) {
  const body = source.clone(true);
  for (const name of layers) {
    const layer = body.getObjectByName(name)!;
    const level = { value: 1 };
    layer.userData = { level, x: layer.position.x, y: layer.position.y, z: layer.position.z };
    layer.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      const display = part.material.name === "Screen";
      part.material = dimmable(part.material, level);
      if (!display) return;
      const picture = screen.clone();
      picture.flipY = false;
      picture.colorSpace = THREE.SRGBColorSpace;
      picture.anisotropy = 8;
      part.material.emissiveMap = picture;
      part.material.emissive.set("#fff");
    });
  }
  const turntable = new THREE.Group();
  turntable.add(body);
  return turntable;
}

function Device({ shot: current, onDrawn, onReady }: DeviceProps) {
  const { scene } = useLoader(GLTFLoader, "/models/laptop.glb");
  const screen = useLoader(THREE.TextureLoader, "/models/screen.webp");
  const model = useMemo(() => assemble(scene, screen), [scene, screen]);
  const renderer = useThree(state => state.gl);
  const get = useThree(state => state.get);
  const invalidate = useThree(state => state.invalidate);
  const device = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0, atX: 0, atY: 0 });
  const slow = useRef(0);

  useEffect(() => {
    const world = get().scene;
    const studio = studioMap(renderer);
    world.environment = studio.texture;
    invalidate();
    return () => {
      world.environment = null;
      studio.dispose();
    };
  }, [renderer, get, invalidate]);

  useEffect(() => {
    // Draw only when something moved: scrolling and the pointer both ask for a frame.
    onReady(invalidate);
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || scrollY > innerHeight * 3) return;
      pointer.current.x = event.clientX / innerWidth - .5;
      pointer.current.y = event.clientY / innerHeight - .5;
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    onDrawn(true);
    invalidate();
    return () => {
      onReady(() => {});
      window.removeEventListener("pointermove", move);
      model.traverse(part => {
        if (part instanceof THREE.Mesh) part.material.dispose();
      });
    };
  }, [model, onReady, onDrawn, invalidate]);

  useFrame(({ size, camera, viewport, setDpr }, delta) => {
    // Drop to a lighter resolution if this computer keeps missing frames.
    // Longer gaps are pauses between scrolls, not slow frames.
    if (delta < .15 && viewport.dpr > 1) {
      slow.current = delta > .024 ? slow.current + 1 : Math.max(0, slow.current - 1);
      if (slow.current > 24) setDpr(1);
    }
    const shot = current.current;
    const table = device.current!;
    const { spread } = shot;
    camera.position.z = 10.6 * Math.max(1, size.height / size.width) / shot.zoom;

    const p = pointer.current;
    const ease = 1 - Math.exp(-Math.min(delta, .05) * 9);
    p.atX += (p.x - p.atX) * ease;
    p.atY += (p.y - p.atY) * ease;
    if (Math.abs(p.x - p.atX) + Math.abs(p.y - p.atY) > .001) invalidate();
    const turn = shot.turn + p.atX * .3;
    table.rotation.set(shot.pitch + p.atY * .12, turn, 0);
    // Keep the open laptop and the taller exploded view centred.
    table.children[0].position.set(0, -.86 + .62 * spread, .25 * (1 - spread));

    const most = Math.max(...layers.map(name => shot[name]));
    for (const name of layers) {
      const layer = table.getObjectByName(name)!;
      const { level, x, y, z } = layer.userData;
      // Slide the layer being described towards its text and dim the others.
      const slide = -.5 * shot[name];
      layer.position.set(x + slide * Math.cos(turn), y, z + slide * Math.sin(turn));
      level.value = 1 + .2 * shot[name] - .55 * (most - shot[name]);
      if (name === "Systems") layer.position.y -= 1.05 * spread;
      if (name === "People") {
        // The lid leaves its hinge and floats above the keys. It leans towards
        // the visitor from every side, so the screen never turns edge-on.
        const lean = -.3 - spread * (.85 + .42 * (1 - Math.cos(shot.turn - .4)));
        const half = 1.15;
        layer.position.y += (1.36 - half * Math.cos(lean) - y) * spread;
        layer.position.z += (-half * Math.sin(lean) - z) * spread;
        layer.rotation.x = lean;
      }
    }
  });
  return <primitive ref={device} object={model} />;
}

export default function SystemScene({ onDrawn }: SceneProps) {
  const container = useRef<HTMLDivElement>(null);
  const shotRef = useRef<Shot>({ spread: 0, turn: TURN, pitch: .3, zoom: 1, People: 0, Process: 0, Systems: 0 });
  const draw = useRef(() => {});
  const onReady = useCallback((next: () => void) => { draw.current = next; }, []);

  useEffect(() => {
    const shot = shotRef.current;
    const el = container.current!;
    const hero = el.closest<HTMLElement>(".masthead")!;
    const sculpture = el.closest<HTMLElement>(".sculpture")!;
    const paths = hero.querySelectorAll<SVGPathElement>(".hero-light path");
    const playhead = { progress: 0 };
    // One clock for wheel easing and the timeline.
    const advance = () => scroller.lenis?.raf(performance.now());
    scroller.driven = true;
    gsap.ticker.add(advance);
    const media = gsap.matchMedia();
    media.add({ desktop: "(min-width: 64rem)", mobile: "(max-width: 63.999rem)" }, context => {
      const desktop = context.conditions?.desktop;
      hero.classList.add("is-animated");
      const timeline = gsap.timeline({
        onUpdate: () => draw.current(),
        scrollTrigger: {
          trigger: hero, start: "top top",
          end: () => "+=" + (hero.offsetHeight - hero.firstElementChild!.clientHeight),
          // The wheel is already eased; easing twice is what makes it feel late.
          scrub: scroller.lenis ? true : .2,
          invalidateOnRefresh: true,
        },
      });
      timeline.fromTo(playhead, { progress: 0 }, {
        progress: 1, ease: "none", duration: 1, onUpdate: () => drawLight(paths, playhead.progress),
      }, 0);
      // Face the screen, lift the laptop apart, then keep turning until it
      // has gone all the way round and closed up again.
      timeline.to(shot, { turn: 0, pitch: .1, zoom: 1.12, duration: .16, ease: "sine.inOut" }, 0)
        .to(shot, { spread: 1, turn: .62, pitch: .4, zoom: .84, duration: .2, ease: "power2.inOut" }, .16)
        .to(shot, { turn: 3.7, duration: .39, ease: "none" }, .36)
        .to(shot, { spread: 0, pitch: .3, zoom: 1, duration: .25, ease: "power2.inOut" }, .75)
        .to(shot, { turn: TURN + 2 * Math.PI, duration: .25, ease: "power1.out" }, .75)
        .to(".scroll-hint", { autoAlpha: 0, duration: .06 }, 0);
      if (desktop) {
        gsap.set(".hero-veil", { x: 0, xPercent: -36 });
        // Uncover the full width of the moving light only while the copy is away.
        timeline.to(".hero-veil", { xPercent: -98, duration: .13 }, .05)
          .to(".hero-veil", { xPercent: -36, duration: .12 }, .25)
          .to(el, { scale: 1.2, duration: .12, ease: "sine.inOut" }, .06)
          .to(el, { scale: 1, duration: .15, ease: "sine.inOut" }, .2)
          .to(".hero-exit", { autoAlpha: 0, y: -65, duration: .11 }, .005)
          .to(el, {
            x: () => hero.clientWidth / 2 - sculpture.offsetLeft - el.clientWidth / 2,
            duration: .12, ease: "power2.inOut",
          }, .06)
          .to(el, { x: 0, duration: .15, ease: "power2.inOut" }, .2)
          .fromTo(".layer-row", { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .05, duration: .09 }, .3)
          .to(".layer-row", { y: -20, stagger: .03, duration: .14 }, .8);
        // Present the layers one at a time, together with their text.
        const rows = gsap.utils.toArray<HTMLElement>(".layer-row", hero);
        layers.forEach((name, i) => {
          const at = .36 + .13 * i;
          timeline.to(shot, { [name]: 1, duration: .04, ease: "power2.out" }, at)
            .to(rows[i], { "--on": 1, duration: .04 }, at)
            .to(shot, { [name]: 0, duration: .05, ease: "power2.inOut" }, at + .11);
          if (i < 2) timeline.to(rows[i], { "--on": 0, duration: .04 }, at + .12);
        });
        timeline.to(rows, { "--on": 1, duration: .05 }, .77);
      }
      return () => hero.classList.remove("is-animated");
    }, hero);
    return () => {
      gsap.ticker.remove(advance);
      scroller.driven = false;
      media.revert();
      drawLight(paths, 0);
    };
  }, []);

  return (
    <div ref={container} className="absolute inset-0">
      {/* Ignore the camera push transform when measuring the drawing buffer. */}
      <Canvas resize={{ offsetSize: true, scroll: false }} frameloop="demand" dpr={[1, 1.5]}
        camera={{ position: [0, 0, 10.6], fov: 26, near: .1, far: 80 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}>
        <directionalLight position={[-4, 7, 4]} intensity={.8} color="#e4ebff" />
        <directionalLight position={[4, 2, -4]} intensity={1.6} color="#ffcc91" />
        <Suspense fallback={null}><Device shot={shotRef} onDrawn={onDrawn} onReady={onReady} /></Suspense>
      </Canvas>
    </div>
  );
}
