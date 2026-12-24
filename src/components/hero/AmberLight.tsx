import trace from "./amber.json";

const strands = [-1, -.79, -.65, -.44, -.28, -.14, 0, .17, .34, .53, .7, .95];

// Interpolate the measured Flow motion in time, then draw smooth quadratic
// segments in the browser. Non-scaling strokes stay fine even on wide screens.
function curve(progress: number, strand: number) {
  const frame = progress * (trace.length - 1);
  const a = Math.floor(frame);
  const b = Math.min(trace.length - 1, a + 1);
  const points = trace[a].map((y, i) => {
    const phase = i * .29 - progress * 7;
    const spread = 19 + 13 * Math.cos(phase) + 7 * Math.sin(phase * 1.7 + strand);
    return y + (trace[b][i] - y) * (frame - a) + strand * spread + 5 * Math.sin(phase + strand * 4);
  });
  const step = 1280 / (points.length - 1);
  let d = `M0 ${points[0].toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    d += `Q${step*i} ${points[i].toFixed(2)} ${step*(i+.5)} ${((points[i]+points[i+1])/2).toFixed(2)}`;
  }
  return d + `T1280 ${points[points.length-1].toFixed(2)}`;
}

/** Phones hide every second strand, so skip drawing those with step 2. */
export function drawLight(paths: NodeListOf<SVGPathElement>, progress: number, step = 1) {
  for (let i = 0; i < paths.length; i += step) paths[i].setAttribute("d", curve(progress, strands[i]));
}

/** The moving light behind the hero, and a still of it behind the contact details. */
export function AmberLight({ className = "hero-light", progress = 0 }) {
  const ink = `${className}-ink`;
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 1280 720" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={ink} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ab5923" />
          <stop offset=".27" stopColor="#ffd797" />
          <stop offset=".48" stopColor="#c36b29" />
          <stop offset=".7" stopColor="#ffe4b0" />
          <stop offset="1" stopColor="#df782d" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${ink})`}>
        {strands.map((strand, i) => (
          <path key={strand} d={curve(progress, strand)} vectorEffect="non-scaling-stroke"
            strokeWidth={i === 6 ? 1.55 : i % 3 === 1 ? 1.05 : .8}
            strokeOpacity={i === 6 ? 1 : .72 - .36 * Math.abs(strand)} />
        ))}
      </g>
    </svg>
  );
}
