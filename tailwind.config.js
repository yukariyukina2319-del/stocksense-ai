/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F4F4F5",
          100: "#E4E4E7",
          500: "#3F3F46",
          600: "#27272A",
          700: "#3F3F46",
        },
        bull: { DEFAULT: "#16A34A", soft: "#DCFCE7", dark: "#14532D" },
        bear: { DEFAULT: "#DC2626", soft: "#FEE2E2", dark: "#7F1D1D" },
        neutral: { DEFAULT: "#6B7280", soft: "#F3F4F6" },
        ink: { DEFAULT: "#18181B", soft: "#71717A" },
        night: { DEFAULT: "#0A0A0A", card: "#171717", line: "#262626" },
      },
    },
  },
  plugins: [],
};
