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
        brand: {
          primary: "#4263EB",
          primaryHover: "#3651C7",
          primarySoft: "#EDF2FF",
          secondary: "#7257E8",
          secondarySoft: "#F3EEFF",
          mint: "#20B486",
          mintSoft: "#E6FAF3",
          amber: "#F4B544",
          amberSoft: "#FEF6E2",
          pink: "#EC4899",
          pinkSoft: "#FDF0F6",
          sky: "#1CB0F6",
          skyDark: "#0E8CC9",
          gold: "#FFC800",
          goldDark: "#D99B00",
          lime: "#58CC02",
          limeDark: "#46A302",
          coral: "#FF4B4B",
          coralDark: "#DC2626",
          bg: "#FAF9F6",
          surface: "#FFFFFF",
          text: "#182033",
          muted: "#6E778C",
          success: "#20B486",
          warning: "#F4B544",
          danger: "#E14D56",
          border: "#E5E9F3",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "'Inter'", "system-ui", "-apple-system", "sans-serif"],
        display: ["'Instrument Serif'", "Georgia", "'Times New Roman'", "serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(24, 32, 51, 0.04), 0 6px 20px rgba(24, 32, 51, 0.04)",
        elevated: "0 12px 32px rgba(66, 99, 235, 0.10), 0 2px 8px rgba(24, 32, 51, 0.05)",
      },
      keyframes: {
        "border-beam": {
          "100%": {
            "offset-distance": "100%",
          },
        },
      },
      animation: {
        "border-beam": "border-beam calc(var(--duration)*1s) infinite linear",
      },
    },
  },
  plugins: [],
};

export default config;
