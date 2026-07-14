import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        wall: "var(--wall)",
        brown: "var(--brown)",
        moss: "var(--moss)",
        sand: {
          DEFAULT: "var(--sand)",
          deep: "var(--sand-deep)",
        },
        surface: "var(--surface)",
        ink: {
          DEFAULT: "var(--ink)",
          muted: "var(--ink-muted)",
          soft: "var(--ink-soft)",
        },
        border: "var(--border)",
        danger: "var(--danger)",
      },
      fontFamily: {
        display: [
          "Arial",
          "Helvetica Neue",
          "Helvetica",
          "sans-serif",
        ],
        sans: [
          "Arial",
          "Helvetica Neue",
          "Helvetica",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-xl": [
          "clamp(2.5rem, 5vw, 3.75rem)",
          { lineHeight: "1.08", letterSpacing: "-0.03em", fontWeight: "700" },
        ],
        "display-lg": [
          "clamp(2rem, 3.5vw, 2.75rem)",
          { lineHeight: "1.15", letterSpacing: "-0.025em", fontWeight: "700" },
        ],
        "display-md": [
          "clamp(1.5rem, 2.5vw, 2rem)",
          { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "600" },
        ],
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        soft: "450ms",
      },
    },
  },
  plugins: [],
};
export default config;
