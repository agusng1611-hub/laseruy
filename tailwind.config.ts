import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        steel: {
          950: "#0B0D0E",
          900: "#101315",
          800: "#171B1E",
          700: "#20262A",
          600: "#2C343A",
          500: "#3D474E",
          400: "#5C6870",
          300: "#8A959B",
          200: "#B8C0C4",
          100: "#E6E9EA"
        },
        laser: {
          DEFAULT: "#FF4A1C",
          dim: "#B8360F",
          glow: "#FF7A4D"
        },
        beam: "#3DF5D1"
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"]
      },
      backgroundImage: {
        blueprint:
          "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)"
      },
      backgroundSize: {
        grid: "28px 28px"
      },
      animation: {
        "dash-trace": "dash 3.2s linear infinite",
        blink: "blink 1.4s steps(1) infinite"
      },
      keyframes: {
        dash: {
          to: { strokeDashoffset: "-200" }
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.25" }
        }
      }
    }
  },
  plugins: []
};

export default config;
