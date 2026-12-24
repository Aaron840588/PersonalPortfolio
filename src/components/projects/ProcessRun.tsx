import type { CSSProperties } from "react";

import type { Walkthrough } from "@/types/portfolio";

/** One sample record passing through each part of the system, joined by a cable. */
export function ProcessRun({ stations }: Pick<Walkthrough, "stations">) {
  return (
    <ol className="run" style={{ "--n": stations.length } as CSSProperties}>
      {stations.map(({ name, label, rows, text }, i) => (
        <li key={name} data-draw="" style={{ "--i": i } as CSSProperties}>
          <i className="jack" aria-hidden="true" />
          <h3>{name}</h3>
          <div className="run-card">
            <p>{label}</p>
            <dl>
              {rows.map(([term, value, who]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}{who ? <small>{who}</small> : null}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="run-text">{text}</p>
        </li>
      ))}
    </ol>
  );
}
