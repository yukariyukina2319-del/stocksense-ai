/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF4FF",
          100: "#DCE7FF",
          500: "#3B6EF6",
          600: "#2F58D6",
          700: "#2546AB",
        },
        bull: { DEFAULT: "#16A34A", soft: "#DCFCE7", dark: "#14532D" },
        bear: { DEFAULT: "#DC2626", soft: "#FEE2E2", dark: "#7F1D1D" },
        neutral: { DEFAULT: "#6B7280", soft: "#F3F4F6" },
        ink: { DEFAULT: "#0F172A", soft: "#475569" },
        night: { DEFAULT: "#0B1120", card: "#141C2F", line: "#1F2A40" },
      },
    },
  },
  plugins: [],
};
