"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useState } from "react";

import { supportsWebGL } from "./webgl";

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
        className={`hero-poster absolute bg-contain bg-center bg-no-repeat transition-opacity duration-300 ${drawn ? "opacity-0" : ""}`}
        style={{ backgroundImage: "url(/models/laptop.webp)" }}
      />
      {ready && (
        <SceneBoundary onError={() => { setDrawn(false); setReady(false); }}>
          <SystemScene onDrawn={setDrawn} />
        </SceneBoundary>
      )}
    </div>
  );
}
