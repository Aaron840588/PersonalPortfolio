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
// the picture rests for a moment. CSS sets the scroll distance for each layout.
const DIVE = [1.005, 1.31];
const END = 1.36;
const STUDIO = { size: 256, sheen: .5 };
const PHONE = "(max-width: 63.999rem)";
/**
 * Everything in the hero follows one clock: the camera, the parts, the captions
 * and the dive. Scrolling sets the time to reach and the clock travels there, so
 * the captions stay in order. Parts travel in their own time, so on a hard flick
 * one may arrive a moment after its caption.
 * CLOCK is how long it takes to catch up, in seconds, and the rest are its top
 * speeds: how much of the story in a second, and how far the laptop may turn.
 */
const CLOCK = .095;
const PACE = { story: 1.2, turn: 12, caption: .42, close: .44, dive: 1.3 };
/**
 * The parts set off when the clock says so, but travel in their own time: a fast
 * scroll would otherwise squeeze a whole move into three frames, which looks like
 * a skip. MOVE is how long they take to follow, then their top speeds a second.
 * They set off EARLY seconds ahead of a moving clock, so they arrive with it.
 */
const MOVE = { time: .1, spread: 2.5, layer: 2.9 };
const EARLY = .13;
/** chase() settles on thousandths, which is too coarse for shares of the scroll. */
const FINE = 50;
/** When the laptop's screen changes from the dashboard to the real page, behind the shut lid. */
const SWAP = .81;
const layers = ["People", "Process", "Systems"] as const;

/**
 * The camera's path: share of the scroll, then turn, pitch, zoom and height.
 * One smooth curve runs through all of it, so the laptop never stops and starts.
 */
const path = [
  [0, TURN, .3, ZOOM, 0],
  [.08, .3, .19, 1.08, 0],
  // Quick round the back, where there is least to see, with the parts already leaving.
  [.15, 1.9, .26, .98, -.03],
  [.235, 4.55, .34, .94, -.09],
  [.32, FULL - .66, .38, .98, -.12],
  [.42, FULL - .6, .3, 1.01, -.12],
  [.52, FULL - .45, .18, 1.07, -.1],
  // The lid stands upright for a moment as it swings shut. Make room above it.
  [.69, FULL - .14, .61, .955, -.77],
  [.725, FULL - .02, .625, .95, -.88],
  [.83, FULL + .32, .69, 1.03, -.4],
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

const near = { turn: 0 } as Shot;
/**
 * The clock's top speed at a moment of the story. A long way behind, it hurries.
 * It changes gradually everywhere: a step in the speed would show as a jolt.
 */
function pace(at: number, goal: number) {
  const behind = Math.abs(goal - at);
  const hurry = 1 + .6 * THREE.MathUtils.smoothstep(behind, .08, .48);
  if (at >= 1) return PACE.dive * hurry;
  // How fast the laptop turns here and just ahead, so the clock brakes before a quick turn.
  const turning = Math.max(...[0, .012, .024, .036].map(ahead => {
    const there = at + Math.sign(goal - at) * ahead;
    follow(near, Math.max(0, there - .004));
    const before = near.turn;
    follow(near, there + .004);
    return Math.abs(near.turn - before) / .008;
  }));
  const free = 1 / (1 / (PACE.story * hurry) + turning / PACE.turn);
  // Let captions breathe in both directions, each about as long. Far behind, catch up evenly.
  const caption = Math.min(free, PACE.caption * (1 + 1.6 * THREE.MathUtils.smoothstep(behind, .2, .6)));
  const reading = THREE.MathUtils.smoothstep(at, .36, .41) * (1 - THREE.MathUtils.smoothstep(at, .84, .89));
  // The laptop shuts and slides to the middle at once, which needs its own time.
  const closing = THREE.MathUtils.smoothstep(at, .84, .89);
  return free + (caption - free) * reading + (Math.min(free, PACE.close * (.5 + .5 * hurry)) - free) * closing;
}

// People: the dashboard floats out. Process: over the keys. Systems: the lid
// shuts and floats back, uncovering the board and fans.
// One layer leaves exactly as the next arrives, so each change is a single
// move, followed by a rest about as long.
const starts = [.38, .565, .725];
const CLOSE = .88;
const parts = ["spread", ...layers] as const;

/** Where each part should be at a moment of the story, 0 to 1. */
function aim(part: typeof parts[number], at: number) {
  const ramp = (from: number, length: number) => THREE.MathUtils.clamp((at - from) / length, 0, 1);
  // The parts leave while the lid's back is turned, and the whole stack rests a
  // moment before the first layer.
  if (part === "spread") return ramp(.125, .21) - ramp(CLOSE, .115);
  const i = layers.indexOf(part);
  // The part sets off a little before its caption, so both arrive together.
  return ramp(starts[i] - .03, .085) - ramp(i < 2 ? starts[i + 1] - .03 : CLOSE, .085);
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
    // Match the still at rest. Leave a little room below the front edge for the copy.
    const top = phone ? (slot.offsetTop - slot.clientHeight * .08) * (1 - shot.stage) + 60 * shot.stage : 0;
    const height = phone ? slot.clientHeight * 1.04 * (1 - shot.stage) + (size.height - 60) * shot.stage : size.height;
    const lens = camera as THREE.PerspectiveCamera;
    lens.setViewOffset(size.width, height, 0, -top, size.width, size.height);
    // Fit the same 10:9 frame as the still, whatever the box.
    lens.position.z = 10.6 * Math.max(1, (10 / 9) * height / size.width) / shot.zoom;
    // Facing you, the laptop would touch the edges of a phone. Held sideways, its
    // canvas is half the screen, which is narrower than any desktop's.
    const sideways = !phone && size.width < 500;
    lens.position.z *= 1 + (phone ? .07 : sideways ? .16 : 0) * shot.face;
    // There the open stack would also touch the menu and the bottom of the screen.
    if (sideways) lens.position.z *= 1 + .15 * shot.spread;
    lens.position.z *= 1 + .16 * shot.room;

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
    spread: 0, turn: TURN, pitch: .3, zoom: ZOOM, lift: 0, hello: 0, stage: 0, face: 0, room: 0, real: 0, People: 0, Process: 0, Systems: 0,
  });
  const render = useRef(() => {});
  const wanted = useRef(false);
  const request = useCallback(() => { wanted.current = true; }, []);
  const screen = useRef([.2, .1, .8, .6]);
  const onFrame = useCallback((next: number[]) => { screen.current = next; }, []);
  const [smooth] = useState(smoothEdges);
  const [sharpness, setSharpness] = useState(() => smooth ? 1.5 : 1.25);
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
    const shot = shotRef.current;
    /** Where the story is, in units of the timeline below. */
    const clock: Chase = { value: 0, speed: 0 };
    const moves = parts.map(part => ({ part, value: 0, speed: 0 }));
    const room: Chase = { value: 0, speed: 0 };
    let settled = true;
    let moving = false;
    const pass = stepper();
    let placed = false;
    const el = container.current!;
    const hero = el.closest<HTMLElement>(".masthead")!;
    const sculpture = el.closest<HTMLElement>(".sculpture")!;
    const paths = hero.querySelectorAll<SVGPathElement>(".hero-light path");
    const wide = window.matchMedia("(min-width: 64rem)");
    const playhead = { dive: 0 };
    const dive = createDive(hero, sculpture, el);
    // One clock, in order: ease the wheel, move the timeline, draw the result.
    const { lenis } = scroller;
    const scroll = () => scroller.lenis?.raf(frameTime());
    let track: ScrollTrigger | null = null;
    let story: gsap.core.Timeline | null = null;
    let shown = -1;
    let lastPose = -1;
    const draw = () => {
      const step = pass(frameTime(), moving);
      if (story && track?.end) {
        // Browsers round the page's position to whole pixels, which a turning
        // laptop shows as tiny hops. The smooth scroller knows the exact value.
        const from = lenis ? lenis.animatedScroll : scrollY;
        const wish = gsap.utils.clamp(0, END, (from - track.start) / (track.end - track.start) * END) * FINE;
        // Nobody watches the first pose, or the hero once it has been passed.
        const jump = !placed || scrollY > hero.offsetHeight;
        // Go through the screen only once the laptop is back in one piece.
        let goal = !jump && !settled && clock.value <= FINE ? Math.min(wish, FINE) : wish;
        // Wait for the lid to come down before passing the change of pictures.
        if (!jump && shot.Systems <= .42) {
          const [before, after] = [(SWAP - .01) * FINE, (SWAP + .01) * FINE];
          if (!shot.real && wish > SWAP * FINE && clock.value <= before) goal = Math.min(goal, before);
          if (shot.real && wish <= SWAP * FINE && clock.value >= after) goal = Math.max(goal, after);
        }
        if (jump) {
          clock.value = goal;
          clock.speed = 0;
        } else if (clock.value !== goal) {
          // Brake immediately on reversal instead of coasting into the next layer.
          if (clock.speed * (goal - clock.value) < 0) clock.speed = 0;
          chase(clock, goal, CLOCK, step, pace(clock.value / FINE, wish / FINE) * FINE);
        }
        placed = true;
        const at = clock.value / FINE;
        // In the dive the laptop stays shut away, whichever way the clock runs.
        const ahead = at >= 1 ? 1 : at + clock.speed / FINE * EARLY;
        for (const move of moves) {
          const place = aim(move.part, ahead);
          if (jump) [move.value, move.speed] = [place, 0];
          else if (move.value !== place) chase(move, place, MOVE.time, step, move.part === "spread" ? MOVE.spread : MOVE.layer);
          if (shot[move.part] === move.value) continue;
          shot[move.part] = move.value;
          request();
        }
        settled = moves.every(move => move.value < .012);
        moving = clock.value !== wish || moves.some(move => move.speed !== 0);
        // The pictures change over behind the shut lid, where nobody sees it: by where
        // the scroll is heading, because after a flick the lid opens again at once.
        // The lid moves first, so by then it is already down.
        const shut = shot.Systems > .42;
        const real = Number((shut ? wish / FINE : at) > SWAP);
        if (shot.real !== real && (jump || shut || !moving || at > .97 || at < .6)) {
          shot.real = real;
          request();
        }
        // Parts still on their way are not where the camera expects them, so it
        // steps back a little until they arrive.
        const late = at >= 1 ? 0 : Math.max(...moves.map(move => Math.abs(aim(move.part, at) - move.value)));
        if (jump) [room.value, room.speed] = [0, 0];
        else if (room.value !== late) chase(room, late, .12, step, 4);
        if (shot.room !== room.value) {
          shot.room = room.value;
          request();
        }
        if (clock.value !== shown) {
          shown = clock.value;
          story.time(at);
          const progress = Math.min(1, at);
          // During the dashboard zoom only the DOM layers move. Keep the final
          // WebGL frame and light paths until the pose changes or we resize.
          if (progress !== lastPose) {
            lastPose = progress;
            follow(shot, progress);
            // Derive framing directly, even on the first draw after a timeline refresh.
            const stage = gsap.utils.clamp(0, 1, (progress - .065) / .14);
            shot.stage = stage * stage * (3 - 2 * stage);
            shot.face = gsap.utils.clamp(0, 1, (progress - .88) / .1);
            drawLight(paths, progress, wide.matches ? 1 : 2);
            request();
          }
        }
      }
      if (wanted.current) {
        wanted.current = false;
        render.current();
      }
      dive.show(playhead.dive, screen.current, playhead.dive && Number(gsap.getProperty(el, "x")));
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
      // draw() sets the time, whatever the visitor scrolls with.
      const timeline = gsap.timeline({ paused: true });
      timeline.to(".scroll-hint", { autoAlpha: 0, duration: .05 }, 0)
        .to(playhead, { dive: 1, duration: DIVE[1] - DIVE[0], ease: "sine.inOut" }, DIVE[0])
        // Holds the timeline open to its full length.
        .to({}, { duration: END - DIVE[1] }, DIVE[1]);
      const rows = gsap.utils.toArray<HTMLElement>(".layer-row", hero);
      starts.forEach((at, i) => {
        const off = starts[i + 1] ?? CLOSE;
        timeline.to(rows[i], { "--on": 1, duration: .04 }, at + .015);
        if (i < 2 || !desktop) timeline.to(rows[i], { "--on": 0, duration: desktop ? .035 : .023 }, off);
      });
      if (desktop) {
        const centre = () => hero.clientWidth / 2 - sculpture.offsetLeft - el.clientWidth / 2;
        gsap.set(".hero-veil", { x: 0, xPercent: -36 });
        // Uncover the full width of the moving light only while the copy is away.
        timeline.to(".hero-veil", { xPercent: -98, duration: .1 }, .04)
          .to(".hero-veil", { xPercent: -36, duration: .1 }, .28)
          .to(el, { scale: 1.2, duration: .13, ease: "sine.inOut" }, .02)
          .to(el, { scale: 1, duration: .17, ease: "sine.inOut" }, .22)
          .to(".hero-exit", { autoAlpha: 0, y: -65, duration: .09 }, .005)
          .to(el, {
            x: centre,
            duration: .13, ease: "sine.inOut",
          }, .02)
          .to(el, { x: 0, duration: .17, ease: "sine.inOut" }, .22)
          .fromTo(rows, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .025, duration: .06 }, .295)
          .to(rows, { autoAlpha: 0, y: -36, stagger: .015, duration: .06 }, .87)
          // Centre stage for the dive.
          .to(".hero-veil", { xPercent: -98, duration: .1 }, .89)
          .to(el, { x: centre, duration: .12, ease: "sine.inOut" }, .88);
      } else {
        // The copy steps aside for the story.
        gsap.set(rows, { visibility: "visible" });
        timeline.to(".hero-copy", { autoAlpha: 0, y: 12, duration: .075 }, .005);
      }
      story = timeline;
      track = ScrollTrigger.create({
        ...range,
        onRefresh: () => {
          // Run to the end once, so every step is measured now and not mid-scroll.
          timeline.progress(0, true).invalidate().progress(1, true);
          shown = lastPose = -1;
          dive.measure();
        },
      });
      return () => {
        track = story = null;
        playhead.dive = 0;
        dive.show(0, screen.current, 0);
        hero.classList.remove("is-animated");
      };
    }, hero);
    return () => {
      gsap.ticker.remove(scroll);
      gsap.ticker.remove(draw);
      gsap.killTweensOf(shot);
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
