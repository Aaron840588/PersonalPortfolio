"use client";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const vertexShader = `
  varying vec3 n, p;
  void main(){
    n = normalMatrix * normal;
    p = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

// Analytic studio reflections keep the metals sharp without a large environment texture.
const fragmentShader = `
  varying vec3 n, p;
  uniform vec3 tint;
  uniform float emitLight;
  void main(){
    vec3 N = normalize(n);
    vec3 R = reflect(vec3(0.,0.,-1.),N);
    float rim = pow(1.-abs(N.z),3.);
    float key = smoothstep(-.7, .9, N.y - .55*N.x);
    float stripe = dot(R, normalize(vec3(.75,.28,.5))) + .095*p.x;
    float shine = exp(-8.*abs(stripe-.68)) + .55*exp(-18.*abs(stripe+.69));
    float grain = fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
    vec3 base = tint*(.21 + .88*key + 3.2*shine + .14*grain);
    base += vec3(.45,.62,.96)*rim*.45;
    base += vec3(1.,.36,.04)*(.48*exp(-11.*abs(p.y+.22))+.24*exp(-13.*abs(p.y-.32)));
    if(p.y > .21 && p.y < .22) base += vec3(.9,.26,.025)*exp(-3.*length(p.xz));
    if(emitLight>0.) base = vec3(1.,.34,.035) * emitLight;
    gl_FragColor = vec4(base,1.);
    #include <colorspace_fragment>
  }
`;

function assemble(source: THREE.Object3D) {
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
      const shader = new THREE.ShaderMaterial({
        vertexShader, fragmentShader,
        uniforms: {
          tint: { value: material.color },
          emitLight: { value: material.name === "Amber" ? 1.55 : 0 },
        },
      });
      layer.add(new THREE.Mesh(mergeGeometries(geometries), shader));
      geometries.forEach(g => g.dispose());
    }
    group.add(layer);
  }
  group.rotation.set(.63, -.64, -.075);
  return group;
}

type Shot = { spread: number; turn: number; pitch: number; zoom: number };
type SceneProps = { onDrawn: (value: boolean) => void };

function Device({ shot, onDrawn }: SceneProps & { shot: Shot }) {
  const { scene } = useLoader(GLTFLoader, "/device.glb");
  const model = useMemo(() => assemble(scene), [scene]);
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

  useFrame(({ viewport, clock }, delta) => {
    const model = device.current!;
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-delta*7);
    const size = Math.min(viewport.width, viewport.height) / 5.15;
    model.scale.setScalar(size*shot.zoom);
    model.position.y = size*.065*Math.sin(time*1.2);
    const tilt = shot.pitch + pointer.current.y*.25 + .028*Math.sin(time*.7);
    const turn = shot.turn + pointer.current.x*.42 + .095*Math.sin(time*.54);
    model.rotation.x += (tilt - model.rotation.x)*ease;
    model.rotation.y += (turn - model.rotation.y)*ease;
    model.rotation.z = -.075*(1-shot.spread);
    model.children.forEach((layer, i) => {
      layer.position.y = (i-1)*(.69 + .98*shot.spread);
      layer.rotation.y = (i-1)*.18*shot.spread;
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
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(el);
    const media = gsap.matchMedia();
    media.add({ desktop: "(min-width: 64rem)", mobile: "(max-width: 63.999rem)" }, context => {
      const desktop = context.conditions?.desktop;
      hero.classList.add("is-animated");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: hero, start: "top top", end: () => "+=" + (hero.offsetHeight - hero.firstElementChild!.clientHeight), scrub: .28, invalidateOnRefresh: true },
      });
      timeline.to(shot, { spread: 1, turn: 1.05, pitch: .29, zoom: .91, duration: .58, ease: "power2.inOut" }, 0)
        .to(shot, { spread: 0, turn: 2.53, pitch: .82, zoom: .93, duration: .28, ease: "power2.inOut" }, .72);
      if (desktop) {
        timeline.to(".hero-exit", { autoAlpha: 0, y: -65, duration: .22 }, .015)
          .fromTo(".layer-row", { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: .095, duration: .17 }, .23)
          .to(".layer-row", { y: -20, stagger: .035, duration: .15 }, .77);
      }
      return () => hero.classList.remove("is-animated");
    }, hero);
    return () => {
      observer.disconnect();
      media.revert();
    };
  }, [shot]);

  return (
    <div ref={container} className="absolute inset-0">
      <Canvas orthographic frameloop={visible ? "always" : "never"} dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], zoom: 90 }} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}><Device shot={shot} onDrawn={onDrawn} /></Suspense>
      </Canvas>
    </div>
  );
}
