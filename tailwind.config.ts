import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#eef4fb",
          100: "#dce9f7",
          700: "#14375f",
          800: "#0f2d50",
          900: "#0b1f3a"
        }
      },
      boxShadow: {
        soft: "0 18px 45px rgba(11, 31, 58, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
