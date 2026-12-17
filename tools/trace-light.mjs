/** Trace the amber centerline in the original Flow export. Run from repo root
 * with node tools/trace-light.mjs path/to/Flow-Amber.mp4 and FFmpeg on PATH. */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const width = 33, height = 180;
const pixels = execFileSync("ffmpeg", [
  "-loglevel", "error", "-i", process.argv[2], "-vf", "fps=6,scale=33:180:flags=area",
  "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1",
], { maxBuffer: 4_000_000 });

const frames = [];
for (let start = 0; start < pixels.length; start += width * height * 3) {
  const row = [];
  for (let x = 0; x < width; x++) {
    let sum = 0, weight = 0;
    for (let y = 0; y < height; y++) {
      const offset = start + (y * width + x) * 3;
      const amber = Math.max(0, pixels[offset] - pixels[offset + 2] - 8);
      sum += y * amber;
      weight += amber;
    }
    row.push(weight ? sum / weight : NaN);
  }
  // At the start of the sweep, the tail can be outside the frame.
  for (let x = 0; x < width; x++) {
    if (!Number.isFinite(row[x])) row[x] = row[x-1] ?? row.find(Number.isFinite) ?? 130;
  }
  frames.push(row);
}
const trace = frames.map((frame, i) => frame.map((_, x) => {
  let value = 0;
  for (let t = -1; t <= 1; t++) {
    const row = frames[Math.max(0, Math.min(frames.length-1, i+t))];
    value += (t === 0 ? 2 : 1) * ((row[x-1] ?? row[x]) + 2*row[x] + (row[x+1] ?? row[x]));
  }
  return Math.round(value * 4 / 16);
}));
writeFileSync("src/components/hero/amber.json", "[\n" + trace.map(row => JSON.stringify(row)).join(",\n") + "\n]\n");
