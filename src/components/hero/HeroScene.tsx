"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const SystemScene = dynamic(() => import("./SystemScene"), { ssr: false });

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function HeroScene() {
  const [ready, setReady] = useState(false);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    // Defer the WebGL bundle until the browser is idle so the headline paints first.
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = () => {
      const active = !motion.matches && supportsWebGL();
      if (!active) setDrawn(false);
      setReady(active);
    };
    motion.addEventListener("change", start);
    const idle = typeof window.requestIdleCallback === "function";
    const id = idle ? window.requestIdleCallback(start, { timeout: 900 }) : window.setTimeout(start, 200);
    return () => {
      motion.removeEventListener("change", start);
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
    >
      <div
        className={`absolute inset-0 bg-contain bg-center bg-no-repeat transition-opacity duration-300 ${drawn ? "opacity-0" : ""}`}
        style={{ backgroundImage: "url(/device.webp)" }}
      />
      {ready ? <SystemScene onDrawn={setDrawn} /> : null}
    </div>
  );
}
