import { ImageResponse } from "next/og";

import { imageResponseTokens } from "@/lib/image-response-tokens";

export const alt = "Aaron Tagapan — Information Systems, operations, and support";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const { color, font } = imageResponseTokens;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: color.paper,
          color: color.ink,
          padding: "58px 64px 52px",
          fontFamily: font.body,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 20,
            borderBottom: `1px solid ${color.rule}`,
            fontSize: 26,
          }}
        >
          <span style={{ fontWeight: 700, letterSpacing: -0.4 }}>Aaron Tagapan</span>
          <span style={{ color: color.muted, fontSize: 16, letterSpacing: 1.4 }}>
            aarontagapan.vercel.app
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 58,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
            <span
              style={{
                marginBottom: 22,
                color: color.accent,
                fontSize: 21,
                fontWeight: 700,
                letterSpacing: 1.6,
              }}
            >
              IT operations, systems and support
            </span>
            {["People, process", "and the systems", "between them."].map((line, index) => (
              <span key={line} style={{
                fontFamily: font.display,
                fontSize: 76,
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: -2.2,
                color: index === 2 ? color.spark : color.ink,
              }}>{line}</span>
            ))}
          </div>
          <svg width="320" height="260" viewBox="0 0 320 260" fill="none">
            <rect x="50" y="18" width="220" height="150" rx="14" fill={color.paperAlt} stroke={color.muted} strokeWidth="3" />
            <path d="M24 196h272l16 28a8 8 0 0 1-7 12H15a8 8 0 0 1-7-12Z" fill={color.paperAlt} stroke={color.muted} strokeWidth="3" />
            <path d="M74 60h44M138 60h44M202 60h44" stroke={color.spark} strokeWidth="16" strokeLinecap="round" />
            <path d="M76 140l34-28 34 16 38-34 34 14 30-26" stroke={color.spark} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            paddingTop: 18,
            borderTop: `1px solid ${color.rule}`,
            color: color.muted,
            fontSize: 16,
          }}
        >
          <span>Los Baños, Laguna, Philippines</span>
          <span>Experience and two personal projects</span>
        </div>
      </div>
    ),
    size,
  );
}
