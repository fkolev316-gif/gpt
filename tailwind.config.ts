import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e7ff",
          200: "#b8d2ff",
          300: "#8bb4ff",
          400: "#5a8dff",
          500: "#3266ff",
          600: "#1f49f5",
          700: "#1839d9",
          800: "#1a33ae",
          900: "#1b3289"
        }
      }
    }
  },
  plugins: []
};

export default config;
