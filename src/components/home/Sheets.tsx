import type { ReactNode } from "react";

/**
 * The paperwork behind each internship highlight, drawn as the pages of the 3D
 * clipboard. They only picture what the text beside them says, so screen
 * readers skip them. Sizes are in `cqw`: hundredths of the sheet's own width.
 */
function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="sheet" aria-hidden="true">
      <div className="sheet-page" data-draw="">
        <p className="sheet-title">{title}</p>
        {children}
      </div>
    </div>
  );
}

/** A line of writing, `w` percent wide. */
const Line = ({ w }: { w: number }) => <span className="sheet-line" style={{ width: `${w}%` }} />;

const Tick = ({ plain }: { plain?: boolean }) => (
  <svg viewBox="0 0 20 20" className="sheet-tick" fill="none">
    <rect x="1.2" y="1.2" width="17.6" height="17.6" rx="4.4" fill={plain ? "none" : "#ffb35c"} stroke={plain ? "#7d8aa8" : "#ffb35c"} strokeWidth="1.6" />
    <path pathLength="1" d="m5.4 10.4 3.2 3.3 6.2-7" stroke="#0b1020" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Specification() {
  return (
    <Sheet title="Functional specification">
      <dl className="sheet-parts">
        <div><dt>Business requirements</dt><dd><Line w={96} /><Line w={72} /></dd></div>
        <div><dt>User stories</dt><dd><Line w={88} /><Line w={94} /></dd></div>
        <div>
          <dt>Acceptance criteria</dt>
          <dd className="sheet-checks"><span><Tick /><Line w={80} /></span><span><Tick /><Line w={62} /></span><span><Tick /><Line w={71} /></span></dd>
        </div>
        <div>
          <dt>Process flows</dt>
          <dd>
            <svg viewBox="0 0 220 40" className="sheet-flow" fill="none" stroke="#33415f" strokeWidth="1.6">
              <rect x="1" y="8" width="42" height="24" rx="12" />
              <rect x="62" y="8" width="42" height="24" rx="4" />
              <path d="m141 4 18 16-18 16-18-16Z" fill="#ffb35c" stroke="#ffb35c" />
              <rect x="177" y="8" width="42" height="24" rx="4" />
              <path pathLength="1" className="sheet-ink" d="M43 20h19M104 20h19M159 20h18" />
            </svg>
          </dd>
        </div>
        <div><dt>System workflows</dt><dd><Line w={90} /><Line w={54} /></dd></div>
      </dl>
    </Sheet>
  );
}

function ProcessMap() {
  return (
    <Sheet title="Process map">
      <svg viewBox="0 0 320 330" className="sheet-map" fill="none">
        <g className="sheet-ink" stroke="#33415f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="1" d="M160 54v32" />
          <path pathLength="1" d="M160 138v36" />
          <path pathLength="1" d="M160 226v16q0 12-12 12H84q-12 0-12 12v4" />
          <path pathLength="1" d="M160 226v16q0 12 12 12h64q12 0 12 12v4" />
        </g>
        <path d="m154 80 6 7 6-7M154 168l6 7 6-7M66 264l6 7 6-7M242 264l6 7 6-7" stroke="#33415f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <g stroke="#33415f" strokeWidth="1.8">
          <rect x="66" y="6" width="188" height="48" rx="24" />
          <rect x="66" y="88" width="188" height="50" rx="7" />
          <rect x="50" y="176" width="220" height="50" rx="7" fill="#ffb35c" stroke="#ffb35c" />
          <rect x="4" y="272" width="138" height="54" rx="7" />
          <path d="M180 281c0-6 30-10 68-10s68 4 68 10v36c0 6-30 10-68 10s-68-4-68-10zM180 281c0 6 30 10 68 10s68-4 68-10" />
        </g>
        <g textAnchor="middle" fill="#0b1020">
          <text x="160" y="35">Existing process</text>
          <text x="160" y="118">Stakeholder requirements</text>
          <text x="160" y="206" fontWeight="700">Functional specification</text>
          <text x="73" y="296"><tspan x="73">Document</tspan><tspan x="73" dy="17">Management System</tspan></text>
          <text x="248" y="304"><tspan x="248">Oracle E-Business</tspan><tspan x="248" dy="16">Suite metadata</tspan></text>
        </g>
      </svg>
    </Sheet>
  );
}

function TestLog() {
  return (
    <Sheet title="Acceptance test">
      <svg viewBox="0 0 320 150" className="sheet-map" fill="none">
        {/* A scanned page, with the fields that text recognition picked out. */}
        <path d="M8 6h92l22 22v116H8z" fill="#f7f9ff" stroke="#8d99b5" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M100 6v22h22" stroke="#8d99b5" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M22 30h52M22 52h70M22 64h48M22 90h34M72 90h30M22 116h78M22 128h56" stroke="#a9b4cd" strokeWidth="4" strokeLinecap="round" />
        <g stroke="#2f5bea" strokeWidth="1.8"><rect x="16" y="44" width="82" height="27" rx="3" /><rect x="16" y="82" width="46" height="16" rx="3" /><rect x="66" y="82" width="42" height="16" rx="3" /></g>
        <g className="sheet-ink" stroke="#2f5bea" strokeWidth="1.6">
          <path pathLength="1" d="M98 57c44 0 42-31 82-31" />
          <path pathLength="1" d="M108 90c36 0 36-15 72-15" />
          <path pathLength="1" d="M39 98c0 44 88 26 141 26" />
        </g>
        {[8, 57, 106].map((y, i) => (
          <g key={y}>
            <rect x="180" y={y} width="134" height="36" rx="5" fill="#fff" stroke="#8d99b5" strokeWidth="1.3" />
            <path d={`M192 ${y + 18}h${[92, 58, 74][i]}`} stroke="#33415f" strokeWidth="5" strokeLinecap="round" />
          </g>
        ))}
      </svg>
      <ul className="sheet-log">
        {["Create test scenarios", "Validate OCR extraction", "Document issues", "Review with stakeholders"].map((step) => (
          <li key={step}><Tick />{step}</li>
        ))}
      </ul>
    </Sheet>
  );
}

export const sheets = [
  { title: "Functional specifications", Page: Specification },
  { title: "Process analysis", Page: ProcessMap },
  { title: "QA and UAT", Page: TestLog },
] as const;
