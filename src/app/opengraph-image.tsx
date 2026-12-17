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
          <svg width="300" height="280" viewBox="0 0 300 280">
            {[148, 86, 24].map(y => (
              <path key={y} d={`M 14 ${y+51} l 136 -51 136 51 v 13 l -136 51 -136 -51 Z`}
                fill={color.paperAlt} stroke={color.spark} strokeWidth="3" />
            ))}
            <path d="M 14 75 L 150 126 L 286 75" fill="none" stroke={color.muted} strokeWidth="2" />
            <path d="M 114 73 L 150 58 L 186 73 L 150 88 Z" fill={color.spark} />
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
