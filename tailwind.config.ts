import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        hexagon: {
          navy: "#0A1628",
          navyLight: "#122038",
          sky: "#00A9E0",   // Hexagon "Sky"
          land: "#7AC142",  // Hexagon "Land"
          sea: "#003C71",   // Hexagon "Sea"
          border: "#1E2E4A",
        },
      },
      fontFamily: {
        sans: ["var(--font-work-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
      },
    },
  },
  plugins: [],
};
export default config;
