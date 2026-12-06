import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#102C46", deep: "#0B2035" },
        teal: { DEFAULT: "#159C91", deep: "#116B66", pale: "#DDF3EF" },
        orange: { DEFAULT: "#F4A261", pale: "#FCE8D5" },
        cream: "#FAF7F0",
        ivory: "#FFFDF9",
        ink: "#20312F",
        muted: "#73817D",
        line: "#E8EAE5"
      },
      fontFamily: { sans: ["var(--font-manrope)", "Manrope", "Inter", "sans-serif"] },
      boxShadow: { card: "0 12px 34px rgba(16, 44, 70, 0.08)" },
      borderRadius: { xl2: "1.125rem" },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "float-soft": { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } }
      },
      animation: { "fade-up": "fade-up .55s ease-out both", "float-soft": "float-soft 5s ease-in-out infinite" }
    }
  },
  plugins: []
};

export default config;
