/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d7fe',
          300: '#a4b9fc',
          400: '#8193f8',
          500: '#667eea',
          600: '#5568d3',
          700: '#4550b8',
          800: '#3d439a',
          900: '#353a80',
        },
        secondary: {
          50: '#f3e8ff',
          100: '#e4d4ff',
          200: '#d0b6fc',
          300: '#b48cf9',
          400: '#9a64f6',
          500: '#764ba2',
          600: '#633b88',
          700: '#523070',
          800: '#44275b',
          900: '#38204b',
        },
      },
    },
  },
  plugins: [],
}
