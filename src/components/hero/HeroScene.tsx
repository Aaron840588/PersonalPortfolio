"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useState } from "react";

const SystemScene = dynamic(() => import("./SystemScene"), { ssr: false });

// A failed model download must leave the portfolio and its poster usable.
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function HeroScene() {
  const [ready, setReady] = useState<boolean | null>(null);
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
      data-static={ready === false || undefined}
      className="absolute inset-0"
    >
      <div
        className={`absolute inset-0 bg-contain bg-center bg-no-repeat transition-opacity duration-300 ${drawn ? "opacity-0" : ""}`}
        style={{ backgroundImage: "url(/device.webp)" }}
      />
      {ready && (
        <SceneBoundary onError={() => { setDrawn(false); setReady(false); }}>
          <SystemScene onDrawn={setDrawn} />
        </SceneBoundary>
      )}
    </div>
  );
}
