import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "icandonate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          background:
            "linear-gradient(145deg, #F3EBE0 0%, #FFF9F1 50%, #E8DCC8 100%)",
          color: "#654321",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 72,
            fontWeight: 700,
            letterSpacing: "-0.04em",
          }}
        >
          icandonate
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 40,
            marginTop: 18,
            color: "#6B492B",
            maxWidth: 900,
            lineHeight: 1.25,
          }}
        >
          Give books a second life. Verified. Trusted. Local.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            marginTop: 28,
            color: "#6E5E2C",
          }}
        >
          Karachi used-book sharing
        </div>
      </div>
    ),
    { ...size },
  );
}
