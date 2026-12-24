import type { CSSProperties } from "react";

import { credentials, education } from "@/data/credentials";
import { primaryExperience } from "@/data/experience";

const FIRST = 2019;
const LAST = 2026;
const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

/** "2025-12" as a place on the axis, in years after the start; `end` covers the whole month or year. */
function place(date: string, end = false) {
  const [year, month] = date.split("-").map(Number);
  return year - FIRST + (month ? (month - (end ? 0 : 1)) / 12 : end ? 1 : 0);
}

/** School, internship and training on one scale of years. */
export function Timeline() {
  const rows = [
    ...[...education].reverse().map((item) => ({
      id: item.id, title: item.qualification, detail: item.institution, period: item.period, work: false,
    })),
    {
      id: primaryExperience.id, title: primaryExperience.role, period: primaryExperience.period, work: true,
      detail: `${primaryExperience.organization}, ${primaryExperience.hours} hours`,
    },
  ];
  const share = (value: number) => `${(100 * value) / years.length}%`;
  const providers = [...new Set(credentials.map(({ provider }) => provider))];

  return (
    <>
      <div className="years" data-draw="">
        <div className="years-axis" aria-hidden="true">
          {years.map((year) => <span key={year}>{year}</span>)}
        </div>
        <ol>
          {rows.map((row, i) => {
            const from = place(row.period.start);
            const to = place(row.period.end, true);
            // Late rows hang their text from the end of the bar, so it stays on the page.
            const late = from > years.length / 2;
            return (
              <li key={row.id} data-late={late || undefined} data-work={row.work || undefined}
                style={{ "--from": share(from), "--rest": share(years.length - to), "--i": i } as CSSProperties}>
                <span className="years-bar" aria-hidden="true" />
                <div>
                  <p className="font-display text-[1.15rem] font-semibold leading-snug">{row.title}</p>
                  <p className="text-ink-2">{row.detail}</p>
                  <p className="text-[0.9rem] tabular-nums text-mute">{row.period.label}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <h3 className="mt-20 text-[1.45rem] font-semibold">Training</h3>
      <dl className="training">
        {providers.map((provider) => (
          <div key={provider}>
            <dt>{provider}</dt>
            {credentials.filter((item) => item.provider === provider).map((item) => (
              <dd key={item.id}>{item.title}<span className="tabular-nums text-mute">{item.year}</span></dd>
            ))}
          </div>
        ))}
      </dl>
    </>
  );
}
