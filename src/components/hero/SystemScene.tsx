"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { scroller } from "@/components/motion/scroller";
import { drawLight } from "./AmberLight";
import { buildLaptop, type Shot } from "./laptop";
import { studioMap } from "./studio";
import { smoothEdges } from "./webgl";

gsap.registerPlugin(ScrollTrigger);

// Facing the headline; the scroll ends one full turn later.
const TURN = -.5;
const FULL = 2 * Math.PI;
const ZOOM = 1.1;
const STUDIO = { size: 256, sheen: .5 };
const PHONE = "(max-width: 63.999rem)";
const layers = ["People", "Process", "Systems"] as const;

type SceneProps = { onDrawn: (value: boolean) => void };
type DeviceProps = SceneProps & { shot: RefObject<Shot>; onReady: (draw: () => void) => void };

function Device({ shot: current, onDrawn, onReady }: DeviceProps) {
  const { scene } = useLoader(GLTFLoader, "/models/laptop.glb");
  const art = useLoader(THREE.TextureLoader, "/models/laptop-art.webp");
  const laptop = useMemo(() => buildLaptop(scene, art), [scene, art]);
  const renderer = useThree(state => state.gl);
  const get = useThree(state => state.get);
  const invalidate = useThree(state => state.invalidate);
  const pointer = useRef({ x: 0, y: 0, atX: 0, atY: 0 });
  const slow = useRef(0);

  useEffect(() => {
    const world = get().scene;
    const canvas = renderer.domElement;
    let studio = studioMap(renderer, STUDIO);
    world.environment = studio.texture;
    // Phones may drop the graphics context while the tab is in the background.
    const restore = () => {
      studio.dispose();
      studio = studioMap(renderer, STUDIO);
      world.environment = studio.texture;
      invalidate();
    };
    canvas.addEventListener("webglcontextrestored", restore);
    invalidate();
    return () => {
      canvas.removeEventListener("webglcontextrestored", restore);
      world.environment = null;
      studio.dispose();
    };
  }, [renderer, get, invalidate]);

  useEffect(() => {
    // Draw only when something moved: scrolling and the pointer both ask for a frame.
    onReady(invalidate);
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || scrollY > innerHeight * 3.5) return;
      pointer.current.x = event.clientX / innerWidth - .5;
      pointer.current.y = event.clientY / innerHeight - .5;
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    let live = true;
    const { camera, scene: world } = get();
    // Compile first, so the still is swapped for a finished frame.
    renderer.compileAsync(world, camera).catch(() => {}).then(() => {
      if (!live) return;
      invalidate();
      requestAnimationFrame(() => requestAnimationFrame(() => { if (live) onDrawn(true); }));
    });
    return () => {
      live = false;
      onReady(() => {});
      window.removeEventListener("pointermove", move);
      laptop.dispose();
    };
  }, [laptop, renderer, get, onReady, onDrawn, invalidate]);

  useFrame(({ size, camera, viewport, setDpr }, delta) => {
    // Step down to a lighter resolution if this device keeps missing frames.
    // Longer gaps are pauses between scrolls, not slow frames.
    if (delta < .15 && viewport.dpr > 1) {
      slow.current = delta > .036 ? slow.current + 1 : Math.max(0, slow.current - 1);
      if (slow.current > 16) {
        slow.current = 0;
        setDpr(viewport.dpr > 1.5 ? 1.5 : 1);
      }
    }

    const shot = current.current;
    // Aim at a box inside the canvas. On phones it grows from the slot above
    // the headline to the whole canvas, without resizing the canvas itself.
    const slot = renderer.domElement.closest<HTMLElement>(".sculpture")!;
    const phone = size.height > slot.clientHeight + 2;
    const top = phone ? slot.offsetTop * (1 - shot.stage) + 60 * shot.stage : 0;
    const height = phone ? slot.clientHeight * (1 - shot.stage) + (size.height - 60) * shot.stage : size.height;
    const lens = camera as THREE.PerspectiveCamera;
    lens.setViewOffset(size.width, height, 0, -top, size.width, size.height);
    // Fit the same 10:9 frame as the still, whatever the box.
    lens.position.z = 10.6 * Math.max(1, (10 / 9) * height / size.width) / shot.zoom;

    const p = pointer.current;
    const ease = 1 - Math.exp(-Math.min(delta, .05) * 9);
    p.atX += (p.x - p.atX) * ease;
    p.atY += (p.y - p.atY) * ease;
    if (Math.abs(p.x - p.atX) + Math.abs(p.y - p.atY) > .001) invalidate();
    laptop.pose(shot, shot.turn + p.atX * .3, shot.pitch + p.atY * .12);
  });
  return <primitive object={laptop.root} />;
}

export default function SystemScene({ onDrawn }: SceneProps) {
  const container = useRef<HTMLDivElement>(null);
  const shotRef = useRef<Shot>({
    spread: 0, turn: TURN, pitch: .3, zoom: ZOOM, lift: 0, hello: 0, stage: 0, People: 0, Process: 0, Systems: 0,
  });
  const draw = useRef(() => {});
  const [smooth] = useState(smoothEdges);
  const [sharpness] = useState(() => smooth && window.matchMedia(PHONE).matches ? 2 : 1.5);
  const onReady = useCallback((next: () => void) => { draw.current = next; }, []);
  const appear = useCallback((value: boolean) => {
    onDrawn(value);
    if (!value || scrollY > 80) return;
    // Wake up: a ripple runs across the keys and the dashboard lifts off the glass.
    gsap.fromTo(shotRef.current, { hello: 0 }, {
      hello: 1, duration: .75, ease: "power2.out", repeat: 1, yoyo: true, repeatDelay: .15, delay: .35,
      onUpdate: () => draw.current(),
    });
  }, [onDrawn]);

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
    media.add({ desktop: "(min-width: 64rem)", mobile: PHONE }, context => {
      const desktop = context.conditions?.desktop;
      hero.classList.add("is-animated");
      const timeline = gsap.timeline({
        onUpdate: () => draw.current(),
        scrollTrigger: {
          trigger: hero, start: "top top",
          end: () => "+=" + (hero.offsetHeight - hero.firstElementChild!.clientHeight),
          // The wheel is already eased; easing twice is what makes it feel late.
          scrub: scroller.lenis ? true : .15,
          invalidateOnRefresh: true,
        },
      });
      timeline.fromTo(playhead, { progress: 0 }, {
        progress: 1, ease: "none", duration: 1, onUpdate: () => drawLight(paths, playhead.progress, desktop ? 1 : 2),
      }, 0);
      // Turn once around while closed, showing the back of the lid, then come apart.
      timeline.to(shot, { turn: 0, pitch: .12, zoom: 1.14, duration: .1, ease: "sine.inOut" }, 0)
        .to(shot, { turn: FULL - .62, duration: .28, ease: "sine.inOut" }, .1)
        .to(shot, { pitch: .4, duration: .26, ease: "sine.inOut" }, .12)
        .to(shot, { spread: 1, duration: .22, ease: "none" }, .24)
        .to(shot, { zoom: .96, duration: .1, ease: "sine.inOut" }, .11)
        .to(shot, { zoom: 1, lift: -.12, duration: .22, ease: "sine.inOut" }, .24)
        // People: the dashboard floats out of the screen.
        .to(shot, { turn: FULL - .42, pitch: .15, zoom: 1.08, lift: -.1, duration: .1, ease: "sine.inOut" }, .45)
        // Process: over the keys.
        .to(shot, { turn: FULL - .1, pitch: .56, zoom: 1.04, lift: -.56, duration: .1, ease: "sine.inOut" }, .59)
        // Systems: the lid shuts and floats back, uncovering the board and fans.
        .to(shot, { turn: FULL + .42, pitch: .64, zoom: 1.04, lift: -.42, duration: .1, ease: "sine.inOut" }, .73)
        // And closed again.
        .to(shot, { spread: 0, duration: .13, ease: "power1.in" }, .865)
        .to(shot, { turn: FULL + TURN, pitch: .3, zoom: ZOOM, lift: 0, duration: .13, ease: "power2.inOut" }, .87)
        .to(".scroll-hint", { autoAlpha: 0, duration: .05 }, 0);
      const rows = gsap.utils.toArray<HTMLElement>(".layer-row", hero);
      layers.forEach((name, i) => {
        const at = .47 + .14 * i;
        timeline.to(shot, { [name]: 1, duration: .05, ease: "power2.out" }, at)
          .to(rows[i], { "--on": 1, duration: .04 }, at)
          .to(shot, { [name]: 0, duration: .05, ease: "power2.inOut" }, at + .115);
        if (i < 2 || !desktop) timeline.to(rows[i], { "--on": 0, duration: .035 }, at + .115);
      });
      if (desktop) {
        gsap.set(".hero-veil", { x: 0, xPercent: -36 });
        // Uncover the full width of the moving light only while the copy is away.
        timeline.to(".hero-veil", { xPercent: -98, duration: .1 }, .04)
          .to(".hero-veil", { xPercent: -36, duration: .1 }, .34)
          .to(el, { scale: 1.2, duration: .1, ease: "sine.inOut" }, .05)
          .to(el, { scale: 1, duration: .12, ease: "sine.inOut" }, .31)
          .to(".hero-exit", { autoAlpha: 0, y: -65, duration: .09 }, .005)
          .to(el, {
            x: () => hero.clientWidth / 2 - sculpture.offsetLeft - el.clientWidth / 2,
            duration: .1, ease: "power2.inOut",
          }, .05)
          .to(el, { x: 0, duration: .13, ease: "power2.inOut" }, .31)
          .fromTo(rows, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .025, duration: .06 }, .39)
          .to(rows, { "--on": 1, duration: .05 }, .88)
          .to(rows, { y: -20, stagger: .02, duration: .1 }, .88);
      } else {
        // The copy steps aside for the story and is back before the page moves on.
        gsap.set(rows, { visibility: "visible" });
        timeline.to(".hero-copy", { autoAlpha: 0, y: -36, duration: .08 }, .01)
          .to(shot, { stage: 1, duration: .16, ease: "power2.inOut" }, .02)
          .to(shot, { stage: 0, duration: .12, ease: "power2.inOut" }, .87)
          .to(".hero-copy", { autoAlpha: 1, y: 0, duration: .07 }, .925);
      }
      return () => hero.classList.remove("is-animated");
    }, hero);
    return () => {
      gsap.ticker.remove(advance);
      gsap.killTweensOf(shot);
      scroller.driven = false;
      media.revert();
      drawLight(paths, 0);
    };
  }, []);

  return (
    <div ref={container} className="hero-canvas">
      {/* Ignore the camera push transform when measuring the drawing buffer. */}
      <Canvas resize={{ offsetSize: true, scroll: false }} frameloop="demand" dpr={[1, sharpness]}
        camera={{ position: [0, 0, 10.6], fov: 26, near: 2, far: 40 }}
        gl={{ antialias: smooth, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}>
        <directionalLight position={[-4, 7, 4]} intensity={1.1} color="#e4ebff" />
        <Suspense fallback={null}><Device shot={shotRef} onDrawn={appear} onReady={onReady} /></Suspense>
      </Canvas>
    </div>
  );
}
