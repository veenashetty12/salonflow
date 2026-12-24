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
        ivory: "#F5F0E8",
        surface: "#FFFCF7",
        beige: "#ECE4D8",
        espresso: "#241A19",
        charcoal: "#241A19",
        burgundy: {
          DEFAULT: "#632C36",
          hover: "#4E2129",
        },
        gold: "#B59A6A",
        rose: {
          DEFAULT: "#C6A29A",
          hover: "#B38A81",
          light: "#F5ECEA",
        },
        sage: {
          DEFAULT: "#6E7864",
          light: "#EDF0EA",
        },
        sand: "#DED4C6",
        warmgrey: "#82766F",
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 4px 24px -6px rgba(36, 26, 25, 0.06)",
        card: "0 12px 36px -10px rgba(36, 26, 25, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
