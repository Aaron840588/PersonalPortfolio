"use client";

import { useEffect, useRef } from "react";

/**
 * A frame counter for real devices, shown only when the address ends in ?fps.
 * It tells skipped frames caused by the page's own work from those caused by
 * the graphics, which no test machine can stand in for.
 */
export function FrameMeter() {
  const box = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!new URLSearchParams(location.search).has("fps")) return;
    const el = box.current!;
    el.hidden = false;
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const card = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    const gaps: number[] = [];
    let normal = Infinity;
    const channel = new MessageChannel();
    let [last, started, busy, frames, late, page, worst, where, shown, seen] = [0, 0, 0, 0, 0, 0, 0, 0, 0, scrollY];
    // The message arrives once the page has finished its part of the frame.
    channel.port1.onmessage = () => { busy = performance.now() - started; };
    let id = requestAnimationFrame(function tick(now) {
      const gap = now - last;
      const moving = scrollY !== seen;
      if (last && gap < 1000) {
        gaps.push(gap);
        if (gaps.length > 120) gaps.shift();
        // The steadiest pace seen so far is the screen's own.
        if (gaps.length > 30) normal = Math.min(normal, [...gaps].sort((a, b) => a - b)[gaps.length >> 2]);
        if (moving && gaps.length > 30) {
          frames += 1;
          if (gap > normal * 1.5) {
            late += 1;
            if (busy > normal * .8) page += 1;
            if (gap > worst) [worst, where] = [gap, scrollY / innerHeight];
          }
        }
        if (now - shown > 500) {
          shown = now;
          const hero = document.querySelector<HTMLCanvasElement>(".sculpture canvas");
          el.textContent = [
            `screen ${Math.round(1000 / normal)} Hz, scale ${devicePixelRatio}, ${innerWidth}x${innerHeight}`,
            `scrolled frames ${frames}, late ${late} (page ${page}, graphics ${late - page})`,
            `worst ${Math.round(worst)} ms at screen ${where.toFixed(1)}`,
            `laptop ${hero ? `${hero.width}x${hero.height}` : "picture"}`,
            card,
          ].join("\n");
        }
      }
      seen = scrollY;
      last = now;
      started = performance.now();
      channel.port2.postMessage(0);
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      channel.port1.close();
    };
  }, []);

  return <pre ref={box} hidden aria-hidden="true" className="frame-meter" />;
}
