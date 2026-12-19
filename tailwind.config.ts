import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        mono: {
          bg: "#ffffff",
          surface: "#fafafa",
          muted: "#f0f0f0",
          border: "#d4d4d4",
          secondary: "#737373",
          ink: "#111111",
        },
      },
    },
  },
  plugins: [],
};
export default config;
