"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

export type Unit = { title: string; note: string; items: readonly string[] };
export type Source = { name: string; type: string; uses: readonly string[] };

type Point = [number, number];

/** Straight runs with rounded corners. */
function route(points: Point[], radius = 13) {
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [before, corner, after] = [points[i - 1], points[i], points[i + 1]];
    const near = (end: Point) => {
      const [dx, dy] = [end[0] - corner[0], end[1] - corner[1]];
      const length = Math.hypot(dx, dy) || 1;
      const share = Math.min(radius, length / 2) / length;
      return [corner[0] + dx * share, corner[1] + dy * share];
    };
    d += `L${near(before)}Q${corner} ${near(after)}`;
  }
  return `${d}L${points[points.length - 1]}`;
}

/**
 * The skills as a rack of network ports. Picking a place runs a cable to
 * every skill used there; the same facts are in the page as text.
 */
export function PatchPanel({ units, sources }: { units: readonly Unit[]; sources: readonly Source[] }) {
  const [picked, setPicked] = useState(0);
  const [cables, setCables] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const source = sources[picked];

  useEffect(() => {
    const root = panel.current!;
    const measure = () => {
      const base = root.getBoundingClientRect();
      const from = root.querySelector("[aria-pressed=true] .jack")!.getBoundingClientRect();
      const x = from.right - base.left - 4;
      const y = from.top + from.height / 2 - base.top;
      const gutter = root.querySelector(".patch-rack")!.getBoundingClientRect().left - base.left - 12;
      // Down the gutter, along the channel under a row, then up into the port.
      // The longest runs take the outside lanes, so no two cables cross.
      const runs = [...root.querySelectorAll(".patch-unit")].flatMap((unit) =>
        [...unit.querySelectorAll("[data-live] .jack")].map((jack, lane) => {
          const box = jack.getBoundingClientRect();
          const port = box.bottom - base.top - 3;
          return { at: box.left + box.width / 2 - base.left, port, channel: port + 17 + lane * 5 };
        }));
      setCables(runs
        .sort((a, b) => Math.abs(a.channel - y) - Math.abs(b.channel - y))
        .map(({ at, port, channel }, i) => {
          const lane = gutter - i * 3;
          return route([[x, y], [lane, y], [lane, channel], [at, channel], [at, port]]);
        }));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(root);
    return () => watch.disconnect();
  }, [picked]);

  return (
    <div ref={panel} className="patch" data-draw="">
      <div className="patch-sources" role="group" aria-label="Show where each skill was used">
        {sources.map((item, i) => (
          <button key={item.name} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
            <span><strong>{item.name}</strong><small>{item.type}</small></span>
            <i className="jack" aria-hidden="true" />
          </button>
        ))}
      </div>
      {/* A new key replays the cables for each choice. */}
      <svg key={picked} className="patch-cables" aria-hidden="true" fill="none">
        {cables.map((d, i) => <path key={i} d={d} pathLength="1" style={{ "--i": i } as CSSProperties} />)}
      </svg>
      <div className="patch-rack">
        {units.map((unit) => (
          <article key={unit.title} className="patch-unit">
            <div>
              <h3>{unit.title}</h3>
              <p>{unit.note}</p>
            </div>
            <ul>
              {unit.items.map((item) => {
                const used = sources.filter(({ uses }) => uses.includes(item)).map(({ name }) => name);
                return (
                  <li key={item} data-live={source.uses.includes(item) || undefined}>
                    <i className="jack" aria-hidden="true" />
                    {item}
                    {used.length ? <span className="sr-only"> (used: {used.join(", ")})</span> : null}
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
