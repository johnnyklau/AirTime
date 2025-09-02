/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",  // expo-router screens
    "./components/*.{js,jsx,ts,tsx}", // shared components
    "./lib/**/*.{js,jsx,ts,tsx}",  // hooks & utilities
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
}