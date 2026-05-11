import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        outfit: ["Outfit", "sans-serif"],
      },
      colors: {
        bauhaus: {
          red: "#D02020",
          blue: "#1040C0",
          yellow: "#F0C020",
          black: "#121212",
          white: "#FFFFFF",
          canvas: "#F0F0F0",
          muted: "#E0E0E0",
          "off-white": "#FFF9C4",
        },
      },
      boxShadow: {
        "bauhaus-sm": "3px 3px 0px 0px #121212",
        "bauhaus-md": "6px 6px 0px 0px #121212",
        "bauhaus-lg": "8px 8px 0px 0px #121212",
        "bauhaus-xl": "12px 12px 0px 0px #121212",
      },
      borderRadius: {
        none: "0px",
        full: "9999px",
      },
      animation: {
        "press": "press 0.1s ease-out",
        "slide-up": "slideUp 0.2s ease-out",
      },
      keyframes: {
        press: {
          "0%": { transform: "translate(0, 0)" },
          "100%": { transform: "translate(2px, 2px)" },
        },
        slideUp: {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
