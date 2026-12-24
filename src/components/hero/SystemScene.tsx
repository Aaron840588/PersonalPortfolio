"use client";

import { advance, Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { atRest, frameTime, scroller } from "@/components/motion/scroller";
import { drawLight } from "./AmberLight";
import { type Chase, chase, stepper } from "./chase";
import { createDive } from "./dive";
import { buildLaptop, type Shot } from "./laptop";
import { ModelLoader } from "./model-loader";
import { breathe, opening, within } from "./opening";
import { studioMap } from "./studio";
import { smoothEdges } from "./webgl";

gsap.registerPlugin(ScrollTrigger);
// By default GSAP measures the page again once every image has loaded, even in
// the middle of a scroll, which shows as a skip. The hero's length depends only
// on the size of the window, so there is nothing to measure.
ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,resize" });

// Facing the headline; the scroll ends with the screen square to the visitor.
const TURN = -.5;
const FULL = 2 * Math.PI;
const ZOOM = 1.1;
// The story takes 1 unit of scroll. Then the camera goes through the screen, and
// the picture rests for a moment. The heights in globals.css are 290 (desktop)
// and 225 (phones) times END.
const DIVE = [1.005, 1.31];
const END = 1.36;
const STUDIO = { size: 256, sheen: .5 };
const PHONE = "(max-width: 63.999rem)";
/**
 * Scrolling sets the pose to reach, and the laptop travels there on its own.
 * Each entry is the time it takes in seconds, and its top speed per second.
 */
const TRAVEL = {
  turn: [.26, 4.2], pitch: [.24, 3], zoom: [.24], lift: [.24], stage: [.24], face: [.16],
  spread: [.24, 2], People: [.28, 2.2], Process: [.28, 2.2], Systems: [.28, 2.2],
} as const;
const moving = Object.keys(TRAVEL) as (keyof typeof TRAVEL)[];
const layers = ["People", "Process", "Systems"] as const;

/**
 * The camera's path: share of the scroll, then turn, pitch, zoom and height.
 * One smooth curve runs through all of it, so the laptop never stops and starts.
 */
const path = [
  [0, TURN, .3, ZOOM, 0],
  [.1, .3, .13, 1.12, 0],
  [.21, 2.2, .22, .98, -.02],
  [.32, 4.3, .34, .97, -.07],
  [.42, FULL - .62, .38, .99, -.1],
  [.49, FULL - .52, .32, 1.02, -.11],
  [.585, FULL - .42, .15, 1.08, -.1],
  [.72, FULL - .1, .56, 1.04, -.56],
  [.85, FULL + .4, .64, 1.04, -.42],
  [.91, FULL + .3, .52, 1.02, -.24],
  // The lid leans back by the same .3, so the screen ends up perfectly upright.
  [1, FULL, .3, 1.16, .02],
];

/** Slopes that never overshoot a key (Fritsch and Carlson's monotone cubic). */
const slopes = path.map((_, i) => [1, 2, 3, 4].map(k => {
  const rate = (a: number, b: number) => (path[b][k] - path[a][k]) / (path[b][0] - path[a][0]);
  if (i === 0 || i === path.length - 1) return 0;
  const [before, after] = [rate(i - 1, i), rate(i, i + 1)];
  return before * after <= 0 ? 0 : 2 * before * after / (before + after);
}));

function follow(shot: Shot, progress: number) {
  let i = 0;
  while (i < path.length - 2 && progress > path[i + 1][0]) i += 1;
  const span = path[i + 1][0] - path[i][0];
  const t = Math.min(1, Math.max(0, (progress - path[i][0]) / span));
  const at = (k: number) => {
    const [a, b, m, n] = [path[i][k], path[i + 1][k], slopes[i][k - 1] * span, slopes[i + 1][k - 1] * span];
    return a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)));
  };
  shot.turn = at(1);
  shot.pitch = at(2);
  shot.zoom = at(3);
  shot.lift = at(4);
}

const MODEL = "/models/laptop.glb";
const ART = "/models/laptop-art.webp";
const HUB = "/models/hub-small.webp";
// Start both downloads together, before anything is drawn.
useLoader.preload(ModelLoader, MODEL);
useLoader.preload(THREE.ImageBitmapLoader, [ART, HUB]);

type SceneProps = { onDrawn: (value: boolean) => void };
type DeviceProps = SceneProps & { shot: RefObject<Shot>; onFrame: (screen: number[]) => void; onReady: (render: () => void) => void; request: () => void; onSlow: (sharpness: number) => void };

function Device({ shot: current, onFrame, onDrawn, onReady, request, onSlow }: DeviceProps) {
  const { scene } = useLoader(ModelLoader, MODEL);
  // A bitmap arrives decoded; an ordinary image would be decoded as it is first drawn.
  const [art, hub] = useLoader(THREE.ImageBitmapLoader, [ART, HUB]);
  const laptop = useMemo(() => buildLaptop(scene, new THREE.CanvasTexture(art), new THREE.CanvasTexture(hub)), [scene, art, hub]);
  const renderer = useThree(state => state.gl);
  const get = useThree(state => state.get);
  const size = useThree(state => state.size);
  const dpr = useThree(state => state.viewport.dpr);
  const pointer = useRef({ x: 0, y: 0, atX: 0, atY: 0 });
  const slow = useRef(0);
  const fast = useRef(false);
  const calm = useRef(0);

  const lit = useRef(Promise.resolve());
  useEffect(() => {
    const world = get().scene;
    const canvas = renderer.domElement;
    let studio: ReturnType<typeof studioMap> | null = null;
    let live = true;
    const light = () => {
      if (!live) return;
      studio?.dispose();
      studio = studioMap(renderer, STUDIO);
      world.environment = studio.texture;
      request();
    };
    lit.current = breathe().then(light);
    // Phones may drop the graphics context while the tab is in the background.
    canvas.addEventListener("webglcontextrestored", light);
    return () => {
      live = false;
      canvas.removeEventListener("webglcontextrestored", light);
      world.environment = null;
      studio?.dispose();
    };
  }, [renderer, get, request]);

  // A new size clears the canvas, so draw again before the browser shows it.
  const started = useRef(false);
  useLayoutEffect(() => {
    if (started.current) advance(frameTime() / 1000, true, get());
  }, [get, size, dpr]);

  useEffect(() => {
    // Draw only when something moved: scrolling and the pointer both ask for a frame.
    // Not before the first draw below, which would build every shader in one go.
    onReady(() => { if (started.current) advance(frameTime() / 1000, true, get()); });
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || current.current.face === 1 || scrollY > innerHeight * 3.5) return;
      pointer.current.x = event.clientX / innerWidth - .5;
      pointer.current.y = event.clientY / innerHeight - .5;
      request();
    };
    window.addEventListener("pointermove", move, { passive: true });
    let live = true;
    opening.files.open();
    const { camera, scene: world } = get();
    Promise.all([
      // The reflections come first: the shaders are built to match them.
      lit.current.then(breathe).then(() => renderer.compileAsync(world, camera)).catch(() => {}),
      within(1200, opening.objects.done),
      // The first draw is the heaviest, so keep it out of a scroll already under way.
    ]).then(() => within(1500, atRest())).then(() => {
      if (!live) return;
      // Draw every part once, hidden ones too, so none has to load as it pops
      // out. The real pose replaces it before the browser shows anything.
      laptop.pose({ ...current.current, spread: 1, hello: .5 }, 0, .4);
      renderer.render(world, camera);
      started.current = true;
      advance(frameTime() / 1000, true, get());
      requestAnimationFrame(() => {
        opening.hero = true;
        if (live) onDrawn(true);
      });
    });
    return () => {
      live = false;
      onReady(() => {});
      window.clearTimeout(calm.current);
      window.removeEventListener("pointermove", move);
      laptop.dispose();
    };
  }, [laptop, current, renderer, get, onReady, onDrawn, request]);

  useFrame(({ size, camera, viewport, setDpr }, delta) => {
    // Step down to a lighter resolution if this device keeps missing frames.
    // The switch waits for a pause, because resizing mid-scroll would itself be
    // a skip. Screens held at 30 frames a second, as in Low Power Mode, are not slow.
    const gap = gsap.ticker.deltaRatio(1000);
    if (gap < 20) fast.current = true;
    if (viewport.dpr > 1.25) {
      slow.current = gap > (fast.current ? 28 : 40) ? slow.current + 2 : Math.max(0, slow.current - 1);
      window.clearTimeout(calm.current);
      if (slow.current > 40) calm.current = window.setTimeout(() => {
        slow.current = 0;
        const next = viewport.dpr > 1.5 ? 1.5 : 1.25;
        // Resize and redraw together, or the laptop would blink.
        setDpr(next);
        advance(frameTime() / 1000, true, get());
        onSlow(next);
      }, 400);
    }

    const shot = current.current;
    // Aim at a box inside the canvas. On phones it grows from the slot above
    // the headline to the whole canvas, without resizing the canvas itself.
    const slot = renderer.domElement.closest<HTMLElement>(".sculpture")!;
    const phone = size.height > slot.clientHeight + 2;
    // The slot's box reaches a tenth past both ends, as .hero-poster does.
    const top = phone ? (slot.offsetTop - slot.clientHeight * .1) * (1 - shot.stage) + 60 * shot.stage : 0;
    const height = phone ? slot.clientHeight * 1.2 * (1 - shot.stage) + (size.height - 60) * shot.stage : size.height;
    const lens = camera as THREE.PerspectiveCamera;
    lens.setViewOffset(size.width, height, 0, -top, size.width, size.height);
    // Fit the same 10:9 frame as the still, whatever the box.
    lens.position.z = 10.6 * Math.max(1, (10 / 9) * height / size.width) / shot.zoom;
    // Facing you, the laptop would touch the edges of a phone. Held sideways, its
    // canvas is half the screen, which is narrower than any desktop's.
    lens.position.z *= 1 + (phone ? .07 : size.width < 500 ? .16 : 0) * shot.face;

    const p = pointer.current;
    const ease = 1 - Math.exp(-Math.min(delta, .05) * 9);
    p.atX += (p.x - p.atX) * ease;
    p.atY += (p.y - p.atY) * ease;
    if (shot.face < 1 && Math.abs(p.x - p.atX) + Math.abs(p.y - p.atY) > .001) request();
    // Hold still for the dive, or the picture taking over would not line up.
    const loose = 1 - shot.face;
    laptop.pose(shot, shot.turn + p.atX * .3 * loose, shot.pitch + p.atY * .12 * loose);
    if (!loose) {
      lens.updateMatrixWorld();
      onFrame(laptop.frame(lens));
    }
  });
  return <primitive object={laptop.root} />;
}

export default function SystemScene({ onDrawn }: SceneProps) {
  const container = useRef<HTMLDivElement>(null);
  const shotRef = useRef<Shot>({
    spread: 0, turn: TURN, pitch: .3, zoom: ZOOM, lift: 0, hello: 0, stage: 0, face: 0, real: 0, People: 0, Process: 0, Systems: 0,
  });
  const render = useRef(() => {});
  const wanted = useRef(false);
  const request = useCallback(() => { wanted.current = true; }, []);
  const screen = useRef([.2, .1, .8, .6]);
  const onFrame = useCallback((next: number[]) => { screen.current = next; }, []);
  const [smooth] = useState(smoothEdges);
  const [sharpness, setSharpness] = useState(() => !smooth ? 1.25 : window.matchMedia(PHONE).matches ? 2 : 1.5);
  const onReady = useCallback((next: () => void) => { render.current = next; }, []);
  const appear = useCallback((value: boolean) => {
    onDrawn(value);
    if (!value || scrollY > 80) return;
    // Wake up: a ripple runs across the keys and the dashboard lifts off the glass.
    gsap.fromTo(shotRef.current, { hello: 0 }, {
      hello: 1, duration: .75, ease: "power2.out", repeat: 1, yoyo: true, repeatDelay: .15, delay: .35,
      onUpdate: request,
    });
  }, [onDrawn, request]);

  useEffect(() => {
    /** What is drawn, and what the scroll asks for. */
    const live = shotRef.current;
    const shot: Shot = { ...live };
    const speeds = Object.fromEntries(moving.map(key => [key, 0])) as Record<(typeof moving)[number], number>;
    const zoomed: Chase = { value: 0, speed: 0 };
    const item: Chase = { value: 0, speed: 0 };
    const pass = stepper();
    let placed = false;
    const el = container.current!;
    const hero = el.closest<HTMLElement>(".masthead")!;
    const sculpture = el.closest<HTMLElement>(".sculpture")!;
    const paths = hero.querySelectorAll<SVGPathElement>(".hero-light path");
    const wide = window.matchMedia("(min-width: 64rem)");
    const playhead = { progress: 0, dive: 0 };
    const dive = createDive(hero, sculpture, el);
    // One clock, in order: ease the wheel, move the timeline, draw the result.
    const { lenis } = scroller;
    const scroll = () => scroller.lenis?.raf(frameTime());
    let track: ScrollTrigger | null = null;
    let story: gsap.core.Timeline | null = null;
    let shown = -1;
    let posed = 0;
    /** Take the laptop one frame closer to where the scroll wants it. */
    const travel = () => {
      const step = pass(frameTime());
      // Nobody watches the first pose, or the hero once it has been passed.
      const unseen = !placed || scrollY > hero.offsetHeight;
      placed = true;
      if (unseen) {
        if (moving.some(key => live[key] !== shot[key]) || live.real !== shot.real) request();
        for (const key of moving) { live[key] = shot[key]; speeds[key] = 0; }
        live.real = shot.real;
        zoomed.value = playhead.dive;
        zoomed.speed = 0;
        return;
      }
      // On the way back, leave the screen before the laptop moves.
      if (!zoomed.value || playhead.dive) {
        let still = true;
        for (const key of moving) {
          if (live[key] === shot[key]) { speeds[key] = 0; continue; }
          const [time, limit] = TRAVEL[key] as readonly [number, number?];
          item.value = live[key];
          item.speed = speeds[key];
          chase(item, shot[key], time, step, limit);
          live[key] = item.value;
          speeds[key] = item.speed;
          // The zoom follows the screen, so it need not wait for the last hair's breadth.
          if (Math.abs(live[key] - shot[key]) > .02) still = false;
          request();
        }
        if (live.real !== shot.real) {
          const hidden = live.Systems > .8 || Math.cos(live.turn) < 0;
          // Wait for the lid to hide the screen, unless the scroll has already moved on.
          const late = posed > .9 || posed < .76;
          if (hidden) live.real = shot.real;
          else if (late) live.real += Math.sign(shot.real - live.real) * Math.min(step * 4, Math.abs(shot.real - live.real));
          request();
          still = false;
        }
        if (!still && !zoomed.value) { request(); return; }
      }
      if (zoomed.value === playhead.dive) return;
      // Someone already heading back up should not have to wait for the screen.
      chase(zoomed, playhead.dive, playhead.progress < .97 ? .09 : .2, step);
      if (!playhead.dive && zoomed.value < .004) zoomed.value = zoomed.speed = 0;
    };
    const draw = () => {
      if (lenis && story && track?.end) {
        // Browsers round the page's position to whole pixels, which a turning
        // laptop shows as tiny hops. The smooth scroller knows the exact value.
        const at = gsap.utils.clamp(0, 1, (lenis.animatedScroll - track.start) / (track.end - track.start));
        if (at !== shown) story.progress(shown = at);
      }
      // Compared here, because GSAP reports no change when a resize rewinds it.
      if (playhead.progress !== posed) {
        posed = playhead.progress;
        follow(shot, posed);
        shot.face = gsap.utils.clamp(0, 1, (posed - .88) / .1);
        shot.real = Number(posed > .82);
        drawLight(paths, posed, wide.matches ? 1 : 2);
      }
      travel();
      if (wanted.current) {
        wanted.current = false;
        render.current();
      }
      dive.show(zoomed.value, screen.current, zoomed.value && Number(gsap.getProperty(el, "x")));
    };
    scroller.driven = true;
    gsap.ticker.add(scroll);
    gsap.ticker.add(draw);
    const media = gsap.matchMedia();
    media.add({ desktop: "(min-width: 64rem)", mobile: PHONE }, context => {
      const desktop = context.conditions?.desktop;
      hero.classList.add("is-animated");
      dive.measure();
      const range = {
        trigger: hero, start: "top top",
        end: () => "+=" + (hero.offsetHeight - hero.firstElementChild!.clientHeight),
      };
      // With a wheel, draw() sets the position. Touch follows the page itself, with
      // no easing of its own: the laptop already travels at its own pace.
      const timeline = gsap.timeline({
        paused: Boolean(lenis),
        scrollTrigger: lenis ? undefined : { ...range, scrub: true, invalidateOnRefresh: true, onRefresh: dive.measure },
      });
      timeline.fromTo(playhead, { progress: 0 }, {
        progress: 1, ease: "none", duration: 1,
      }, 0);
      // The parts come away as the turn brings the screen back into view, and the
      // whole stack rests a moment before the first layer. Each part eases itself,
      // so these run evenly: a second ease on top would make them snap.
      timeline.to(shot, { spread: 1, duration: .15, ease: "none" }, .27)
        .to(shot, { spread: 0, duration: .115, ease: "none" }, .88)
        .to(".scroll-hint", { autoAlpha: 0, duration: .05 }, 0)
        .to(playhead, { dive: 1, duration: DIVE[1] - DIVE[0], ease: "sine.inOut" }, DIVE[0])
        .to(playhead, { dive: 1, duration: END - DIVE[1] }, DIVE[1]);
      // People: the dashboard floats out. Process: over the keys. Systems: the lid
      // shuts and floats back, uncovering the board and fans.
      const rows = gsap.utils.toArray<HTMLElement>(".layer-row", hero);
      // One layer leaves exactly as the next arrives, so each change is a single
      // move, followed by a rest about as long.
      const [move, next] = [.07, .135];
      layers.forEach((name, i) => {
        const at = .485 + next * i;
        const off = i < 2 ? at + next : .88;
        // The part sets off a little before its caption, so both arrive together.
        timeline.to(shot, { [name]: 1, duration: move, ease: "none" }, at - .03)
          .to(rows[i], { "--on": 1, duration: .04 }, at + .015)
          .to(shot, { [name]: 0, duration: move, ease: "none" }, i < 2 ? off - .03 : off);
        if (i < 2 || !desktop) timeline.to(rows[i], { "--on": 0, duration: desktop ? .035 : .023 }, off);
      });
      if (desktop) {
        const centre = () => hero.clientWidth / 2 - sculpture.offsetLeft - el.clientWidth / 2;
        gsap.set(".hero-veil", { x: 0, xPercent: -36 });
        // Uncover the full width of the moving light only while the copy is away.
        timeline.to(".hero-veil", { xPercent: -98, duration: .1 }, .04)
          .to(".hero-veil", { xPercent: -36, duration: .1 }, .34)
          .to(el, { scale: 1.2, duration: .13, ease: "sine.inOut" }, .02)
          .to(el, { scale: 1, duration: .17, ease: "sine.inOut" }, .28)
          .to(".hero-exit", { autoAlpha: 0, y: -65, duration: .09 }, .005)
          .to(el, {
            x: centre,
            duration: .13, ease: "sine.inOut",
          }, .02)
          .to(el, { x: 0, duration: .17, ease: "sine.inOut" }, .28)
          .fromTo(rows, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .025, duration: .06 }, .39)
          .to(rows, { autoAlpha: 0, y: -36, stagger: .015, duration: .06 }, .87)
          // Centre stage for the dive.
          .to(".hero-veil", { xPercent: -98, duration: .1 }, .89)
          .to(el, { x: centre, duration: .12, ease: "sine.inOut" }, .88);
      } else {
        // The copy steps aside for the story.
        gsap.set(rows, { visibility: "visible" });
        timeline.to(".hero-copy", { autoAlpha: 0, y: -36, duration: .08 }, .01)
          .to(shot, { stage: 1, duration: .16, ease: "power2.inOut" }, .02);
      }
      if (lenis) {
        story = timeline;
        track = ScrollTrigger.create({
          ...range,
          onRefresh: () => {
            // Run to the end once, so every step is measured now and not mid-scroll.
            timeline.progress(0, true).invalidate().progress(1, true);
            shown = -1;
            dive.measure();
          },
        });
      }
      return () => {
        track = story = null;
        playhead.dive = zoomed.value = zoomed.speed = 0;
        dive.show(0, screen.current, 0);
        hero.classList.remove("is-animated");
      };
    }, hero);
    return () => {
      gsap.ticker.remove(scroll);
      gsap.ticker.remove(draw);
      gsap.killTweensOf(live);
      scroller.driven = false;
      media.revert();
      drawLight(paths, 0);
    };
  }, [request]);

  return (
    <div ref={container} className="hero-canvas">
      {/* Ignore the camera push transform when measuring the drawing buffer. */}
      {/* Reading the shader log makes the page wait for the graphics card. */}
      {/* The default card is the one that draws the page. On laptops with two, asking for
          the faster one can mean copying every frame between them. */}
      <Canvas onCreated={({ gl }) => { gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; }}
        resize={{ offsetSize: true, scroll: false }} frameloop="never" dpr={[1, sharpness]}
        camera={{ position: [0, 0, 10.6], fov: 26, near: 2, far: 40 }}
        gl={{ antialias: smooth, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "default" }}>
        <directionalLight position={[-4, 7, 4]} intensity={1.1} color="#e4ebff" />
        <Suspense fallback={null}><Device shot={shotRef} onFrame={onFrame} onDrawn={appear} onReady={onReady} request={request} onSlow={setSharpness} /></Suspense>
      </Canvas>
    </div>
  );
}
