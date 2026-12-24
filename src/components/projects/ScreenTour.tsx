import Image from "next/image";
import type { CSSProperties } from "react";

import type { Area, ProjectMedia, Walkthrough } from "@/types/portfolio";

/**
 * Works out how far to enlarge a screenshot so that `area` fills the frame.
 * Lengths are in frame widths; `shape` is the frame's height.
 */
function closeUp(media: ProjectMedia, [left, top, width, height]: Area, shape: number, most: number) {
  const ratio = media.height / media.width;
  const w = Math.min(1, shape / ratio);
  const h = w * ratio;
  const [x, y] = [(1 - w) / 2, (shape - h) / 2];
  const scale = Math.max(Math.min(most, .9 / (width * w), .84 * shape / (height * h)), 1);
  // Centre the area, but never pull the picture's edge into the frame.
  const settle = (start: number, size: number, middle: number, frame: number) => {
    const shift = frame / 2 - start - scale * middle * size;
    return scale * size < frame ? shift : Math.min(-start, Math.max(frame - start - scale * size, shift));
  };
  const dx = settle(x, w, left + width / 2, 1);
  const dy = settle(y, h, top + height / 2, shape);
  const percent = (value: number) => `${+(value * 100).toFixed(2)}%`;
  return {
    scale,
    width: w,
    style: {
      "--w": percent(w),
      "--x": percent(x),
      "--y": percent(y / shape),
      "--move": `translate(${percent(dx / w)}, ${percent(dy / h)}) scale(${scale.toFixed(3)})`,
      // The outline sits a little outside the area.
      "--left": percent(x + dx + scale * left * w - .012),
      "--top": percent((y + dy + scale * top * h - .012) / shape),
      "--wide": percent(scale * width * w + .024),
      "--high": percent((scale * height * h + .024) / shape),
    },
  };
}

const rename = (style: Record<string, string>) =>
  Object.fromEntries(Object.entries(style).map(([name, value]) => [name.replace("--", "--p-"), value]));

/** Screenshots that zoom in on the part being talked about, stacking up as you scroll. */
export function ScreenTour({ media, stops }: { media: readonly ProjectMedia[] } & Pick<Walkthrough, "stops">) {
  return (
    <ol className="tour" style={{ "--n": stops.length + 1 } as CSSProperties}>
      {stops.map(({ media: index, area, close, title, text }, i) => {
        const screen = media[index];
        const wide = closeUp(screen, area, 9 / 16, 2.6);
        const phone = closeUp(screen, close ?? area, 4 / 5, 3.6);
        const first = stops.findIndex((stop) => stop.media === index) === i;
        // Phones have three dots to a pixel; two are plenty for a picture of text.
        const share = Math.round(phone.scale * phone.width * 92);
        return (
          <li key={title} style={{ "--row": i + 1 } as CSSProperties}>
            <a className="shot" href={screen.src} target="_blank" rel="noreferrer" data-draw="" style={{ ...wide.style, ...rename(phone.style) } as CSSProperties}>
              <span className="shot-frame">
                <Image
                  src={screen.src}
                  alt={first ? screen.alt : `A closer look at the same screen: ${title}.`}
                  width={screen.width}
                  height={screen.height}
                  sizes={`(max-width: 47.999rem) and (min-resolution: 2.5dppx) ${Math.round(share * .72)}vw, (max-width: 47.999rem) ${share}vw, ${Math.round(wide.scale * wide.width * 48)}rem`}
                  quality={75}
                />
                <span className="shot-mark" aria-hidden="true" />
              </span>
              <span className="sr-only"> (opens the whole screen in a new tab)</span>
            </a>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
