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
    const start = () => setReady(!window.matchMedia("(prefers-reduced-motion: reduce)").matches && supportsWebGL());
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 900 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 200);
    return () => clearTimeout(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
    >
      <div
        className={`absolute inset-0 bg-contain bg-center bg-no-repeat transition-opacity duration-300 ${drawn ? "opacity-0" : ""}`}
        style={{ backgroundImage: "url(/knot.webp)" }}
      />
      {ready ? <SystemScene onDrawn={setDrawn} /> : null}
    </div>
  );
}
