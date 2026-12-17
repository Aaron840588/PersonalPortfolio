"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { finish, studioMap } from "./studio";

gsap.registerPlugin(ScrollTrigger);

function assemble(source: THREE.Object3D) {
  const gap = new THREE.Uniform(0);
  const group = new THREE.Group();
  for (const name of ["Systems", "Process", "People"]) {
    const part = source.getObjectByName(name)!;
    const layer = new THREE.Group();
    const batches = new Map<THREE.MeshStandardMaterial, THREE.BufferGeometry[]>();
    // Combine repeated fins, fasteners and indicators within each moving plate.
    for (const child of part.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      child.updateMatrix();
      const geometry = child.geometry.clone().applyMatrix4(child.matrix);
      const batch = batches.get(child.material) ?? [];
      batch.push(geometry);
      batches.set(child.material, batch);
    }
    for (const [material, geometries] of batches) {
      const surface = finish(material, name, gap);
      layer.add(new THREE.Mesh(mergeGeometries(geometries), surface));
      geometries.forEach(g => g.dispose());
    }
    group.add(layer);
  }
  group.rotation.set(.63, -.64, -.075);
  group.userData.gap = gap;
  return group;
}

type Shot = { spread: number; turn: number; pitch: number; zoom: number };
type SceneProps = { onDrawn: (value: boolean) => void };

function Device({ shot, onDrawn }: SceneProps & { shot: Shot }) {
  const { scene } = useLoader(GLTFLoader, "/device.glb");

  const model = useMemo(() => assemble(scene), [scene]);
  const renderer = useThree(state => state.gl);
  const get = useThree(state => state.get);
  useEffect(() => {
    const world = get().scene;
    const studio = studioMap(renderer);
    world.environment = studio.texture;
    return () => {
      world.environment = null;
      studio.dispose();
    };
  }, [renderer, get]);
  const device = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.current.x = event.clientX / innerWidth - .5;
      pointer.current.y = event.clientY / innerHeight - .5;
    };
    window.addEventListener("pointermove", move);
    onDrawn(true);
    return () => {
      window.removeEventListener("pointermove", move);
      model.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
    };
  }, [model, onDrawn]);

  useFrame(({ size: frame, clock, camera, scene: world }, delta) => {
    const model = device.current!;
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-delta*14);
    model.userData.gap.value = shot.spread;
    const fit = Math.max(1, frame.height / frame.width);
    camera.position.z = 11.45 * fit / shot.zoom;
    world.environmentRotation.y = .26*Math.sin(time*.42) + .38*shot.turn;
    model.position.y = .045*Math.sin(time*1.2) + .085;
    model.position.x = -.055*Math.sin(shot.turn);

    const tilt = shot.pitch + pointer.current.y*.17 + .028*Math.sin(time*.7);
    const turn = shot.turn + pointer.current.x*.42 + .095*Math.sin(time*.54);
    model.rotation.x += (tilt - model.rotation.x)*ease;
    model.rotation.y += (turn - model.rotation.y)*ease;
    model.rotation.z = -.045*(1-shot.spread);
    model.children.forEach((layer, i) => {
      layer.position.y = (i-1)*(.73 + .93*shot.spread + .12*Math.sin(shot.spread*Math.PI)*(i-1));
      layer.rotation.y = (i-1)*.23*shot.spread;
    });
  });
  return <primitive ref={device} object={model} />;
}

export default function SystemScene({ onDrawn }: SceneProps) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [shot] = useState<Shot>(() => ({ spread: 0, turn: -.64, pitch: .63, zoom: 1 }));

  useEffect(() => {
    const el = container.current!;
    const hero = el.closest<HTMLElement>(".masthead")!;
    const stage = el.closest<HTMLElement>(".sculpture")!;
    const film = hero.querySelector<HTMLVideoElement>(".hero-light")!;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // Seek to the newest requested frame once decoding catches up. Never queue
    // intermediate frames during a fast fling or an anchor jump.
    const playhead = { progress: 0 };
    const seek = () => {
      if (film.seeking || !Number.isFinite(film.duration)) return;
      const time = playhead.progress * Math.max(0, film.duration - 1 / 24);
      if (Math.abs(film.currentTime - time) > 1 / 48) film.currentTime = time;
    };
    const loaded = () => {
      film.dataset.ready = "true";
      seek();
    };
    if (!connection?.saveData) {
      film.addEventListener("loadeddata", loaded);
      film.addEventListener("seeked", seek);
      film.preload = "auto";
      film.src = "/amber-light.mp4";
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(el);
    const media = gsap.matchMedia();
    media.add({ desktop: "(min-width: 64rem)", mobile: "(max-width: 63.999rem)" }, context => {
      const desktop = context.conditions?.desktop;
      hero.classList.add("is-animated");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: hero, start: "top top", end: () => "+=" + (hero.offsetHeight - hero.firstElementChild!.clientHeight), scrub: .28, invalidateOnRefresh: true },
      });
      timeline.fromTo(playhead, { progress: 0 }, {
        progress: 1, ease: "none", duration: 1, onUpdate: seek,
      }, 0);
      // Push in on the lit seam, crane up through the separation,
      // then orbit the exposed stack before its final docking motion.
      timeline.to(shot, { spread: .08, turn: -.09, pitch: .24, zoom: 1.14, duration: .21, ease: "sine.inOut" }, 0)
        .to(shot, { spread: 1, turn: .66, pitch: .31, zoom: .87, duration: .32, ease: "power2.inOut" }, .21)
        .to(shot, { turn: 1.22, pitch: .41, zoom: .86, duration: .21, ease: "sine.inOut" }, .53)
        .to(shot, { spread: 0, turn: 2.32, pitch: .79, zoom: .94, duration: .26, ease: "power2.inOut" }, .74)
        .to(".scroll-hint", { autoAlpha: 0, duration: .08 }, 0);
      if (desktop) {
        // Open the full width of the moving light only while the copy is away.
        timeline.to(film, { "--reveal": "-30%", duration: .16 }, .07)
          .to(film, { "--reveal": "32%", duration: .15 }, .30)
          .to(el, { scale: 1.36, duration: .15, ease: "sine.inOut" }, .09)
          .to(el, { scale: 1, duration: .18, ease: "sine.inOut" }, .265)
          .to(".hero-exit", { autoAlpha: 0, y: -65, duration: .14 }, .005)
          .to(el, {
            x: () => hero.clientWidth / 2 - stage.offsetLeft - el.clientWidth / 2,
            duration: .15, ease: "power2.inOut",
          }, .085)
          .to(el, { x: 0, duration: .18, ease: "power2.inOut" }, .265)
          .fromTo(".layer-row", { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .068, duration: .11 }, .37)
          .to(".layer-row", { y: -20, stagger: .035, duration: .15 }, .77);
      }
      return () => hero.classList.remove("is-animated");
    }, hero);
    return () => {
      observer.disconnect();
      media.revert();
      film.removeEventListener("loadeddata", loaded);
      film.removeEventListener("seeked", seek);
      delete film.dataset.ready;
      film.removeAttribute("src");
      film.load();
    };
  }, [shot]);

  return (
    <div ref={container} className="absolute inset-0">
      {/* Ignore the camera push transform when measuring the drawing buffer. */}
      <Canvas resize={{ offsetSize: true, scroll: false }} frameloop={visible ? "always" : "never"} dpr={[1, 1.5]}
        camera={{ position: [0, 0, 11.45], fov: 26, near: .1, far: 80 }} gl={{ antialias: true, alpha: true }}>
        <directionalLight position={[-4, 7, 4]} intensity={1.55} color="#e4ebff" />
        <directionalLight position={[4, 2, -4]} intensity={2.4} color="#ffcc91" />
        <Suspense fallback={null}><Device shot={shot} onDrawn={onDrawn} /></Suspense>
      </Canvas>
    </div>
  );
}
