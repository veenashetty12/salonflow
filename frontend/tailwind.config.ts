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
        ivory: "#FAF8F5",
        beige: "#F0EAE2",
        charcoal: "#252321",
        warmgrey: "#77716B",
        rose: {
          DEFAULT: "#B9827B",
          hover: "#A56E67",
          light: "#F6ECEA",
        },
        sage: {
          DEFAULT: "#87917C",
          light: "#EFF2EC",
        },
        sand: "#E8E1D9",
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 4px 20px -4px rgba(37, 35, 33, 0.06)",
        card: "0 8px 30px -8px rgba(37, 35, 33, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
