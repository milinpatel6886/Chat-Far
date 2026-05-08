/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#00c89a",
          dark: "#00a37e",
          dim: "rgba(0,200,154,0.12)",
        },
        dark: {
          900: "#0a0f14",
          800: "#111720",
          700: "#181f2a",
          600: "#1e2736",
          500: "#242e3f",
          400: "#2d3a4f",
        },
      },
      fontFamily: {
        sans: ["'DM Sans'", "sans-serif"],
        mono: ["'DM Mono'", "monospace"],
      },
      animation: {
        "bounce-dot": "bounceDot 0.9s ease-in-out infinite",
        ping2: "ping 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
