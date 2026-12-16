"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// The tube's UVs run along and around the knot. Filter the engraved
// ridges at grazing angles so they don't shimmer on small screens.
const vertexShader = `
  varying vec2 surface;
  varying vec3 n;
  void main() {
    surface = uv;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragmentShader = `
  varying vec2 surface;
  varying vec3 n;
  uniform float phase;
  void main() {
    vec3 normal = normalize(n);
    vec3 r = reflect(vec3(0.,0.,-1.), normal);
    float key = dot(r, normalize(vec3(-.5,.85,.3)));
    float strip = exp(-13.*abs(key-.48)) + .65*exp(-25.*abs(key+.42));
    float rim = pow(1.-max(normal.z,0.), 2.);
    float groove = 72.*surface.y + 6.*surface.x;
    float lines = mix(.52, .5+.5*cos(6.283185*groove), 1.-smoothstep(.22,.65,fwidth(groove)));
    float light = .5+.5*cos(6.283185*(surface.x*3.-phase));
    float gold = smoothstep(.58,.98,light);
    vec3 tint = mix(vec3(.38,.53,.82),vec3(1.,.49,.14),gold);
    vec3 metal = tint*(.055+.22*max(key,0.)+.9*strip+.32*rim);
    metal += vec3(.85,.87,1.)*(.5*pow(max(key,0.),12.)+.2*rim);
    metal *= .18+1.52*lines;
    metal += vec3(1.,.63,.28)*pow(light,32.)*(.12+.9*lines);
    gl_FragColor = vec4(metal, 1.);
    #include <colorspace_fragment>
  }
`;

function Sculpture({ animate }: { animate: boolean }) {
  const mesh = useRef<THREE.Mesh<THREE.TorusKnotGeometry, THREE.ShaderMaterial>>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [uniforms] = useState(() => ({ phase: { value: 0 } }));

  useEffect(() => {
    if (!animate) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.x = e.clientX / window.innerWidth - .5;
      pointer.current.y = e.clientY / window.innerHeight - .5;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [animate]);

  useFrame(({ viewport }, delta) => {
    const object = mesh.current;
    if (!object) return;
    const dt = animate ? Math.min(delta, .05) : 0;
    const phase = object.material.uniforms.phase;
    phase.value = animate ? phase.value + dt * .065 : 0;
    const progress = animate ? THREE.MathUtils.clamp(window.scrollY / window.innerHeight, 0, 1) : 0;
    const t = phase.value * Math.PI * 2;
    const ease = animate ? 1 - Math.exp(-dt * 5) : 1;
    const rotation = object.rotation;
    rotation.x += (.24 + .16*Math.sin(t) + pointer.current.y*.45 + progress*.95 - rotation.x)*ease;
    rotation.y += (-.26 + .28*Math.sin(t*.7) + pointer.current.x*.55 - rotation.y)*ease;
    rotation.z = .35 + .14*Math.sin(t*.5) + progress*1.45;
    object.scale.setScalar(Math.min(viewport.width, viewport.height) / 3.95);
  });

  return (
    <mesh ref={mesh} rotation={[.24, -.26, .35]}>
      <torusKnotGeometry args={[1, .36, 384, 64, 2, 3]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}

export default function SystemScene({ onDrawn }: { onDrawn: (value: boolean) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (container.current) observer.observe(container.current);
    return () => {
      motion.removeEventListener("change", sync);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={container} className="absolute inset-0">
      <Canvas
        onCreated={() => onDrawn(true)}
        orthographic
        frameloop={visible ? (reduced ? "demand" : "always") : "never"}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], zoom: 90 }}
        gl={{ antialias: true, alpha: true }}
      >
        <Sculpture animate={!reduced} />
      </Canvas>
    </div>
  );
}
