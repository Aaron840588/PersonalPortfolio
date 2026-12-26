import Image from "next/image";
import type { ReactNode } from "react";

/** The page's three layers: people (headset), process (checklist), systems (server). */
export type Layer = "people" | "process" | "systems";

const PATHS: Record<Layer, string> = {
  people: "M2.5 9.5V8a5.5 5.5 0 0 1 11 0v1.5M2.5 9h2v4h-2zM11.5 9h2v4h-2zM13.5 13c0 1.2-1.4 1.8-3.5 1.8",
  process: "M3.5 2.5h9v12h-9zM6 1.5h4v2H6zM5.5 7l1 1 1.6-1.8M5.5 11l1 1 1.6-1.8M10 7.4h1M10 11.4h1",
  systems: "M2.5 2h11v5h-11zM2.5 9h11v5h-11zM5 4.5h.01M5 11.5h.01M8 4.5h3M8 11.5h3",
};

export function LayerMark({ layer, className = "size-3.5" }: { layer: Layer; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[layer]} />
    </svg>
  );
}

const LAYER_NAME: Record<Layer, string> = {
  people: "People",
  process: "Process",
  systems: "Systems",
};

const OBJECT: Record<Layer, string> = { people: "headset", process: "clipboard", systems: "server" };

/** A still that SectionObjects replaces with the live model. */
function LayerObject({ layer }: { layer: Layer }) {
  const name = OBJECT[layer];
  return (
    <span aria-hidden="true" className="layer-object" data-object={name}>
      <Image src={`/models/${name}.webp`} alt="" width={640} height={640} sizes="21rem" />
    </span>
  );
}

type SectionHeadingProps = {
  id: string;
  layer?: Layer;
  title: string;
  intro?: string;
  /** Goes under the introduction, beside the object. */
  children?: ReactNode;
};

/** A section title set like a sheet in a drawing set: the layer it belongs to, then the title. */
export function SectionHeading({ id, layer, title, intro, children }: SectionHeadingProps) {
  return (
    <div className="section-heading grid gap-6 border-t border-line pt-6 md:grid-cols-12">
      <div className="flex items-end justify-between gap-4 self-start md:col-span-3 md:block md:pt-[1.1rem]">
        {layer ? (
          <>
            <p className="flex items-center gap-2 text-[0.9rem] text-mute">
              <LayerMark layer={layer} className="size-4 text-ink-2" />
              {LAYER_NAME[layer]} layer
            </p>
            <LayerObject layer={layer} />
          </>
        ) : null}
      </div>
      <div className="md:col-span-9">
        <h2 id={id} className="text-[clamp(2.3rem,5vw,4rem)] font-semibold leading-[0.98] tracking-[-0.035em]">
          {title}
        </h2>
        {intro ? <p className="mt-4 max-w-[38rem] text-[1.08rem] text-ink-2">{intro}</p> : null}
        {children}
      </div>
    </div>
  );
}
