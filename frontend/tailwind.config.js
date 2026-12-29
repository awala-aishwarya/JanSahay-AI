/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0B1D33",
          800: "#0F2744",
          700: "#183B63",
          100: "#E4ECF5",
          50: "#F2F6FA",
        },
        teal: {
          700: "#0A6463",
          600: "#0D7C7B",
          500: "#149694",
          50: "#EBF7F6",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Noto Sans Telugu",
          "Noto Sans Devanagari",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
