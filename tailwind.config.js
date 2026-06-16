/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff7ed',   // very soft orange tint
          100: '#ffedd5',  // soft orange tint
          200: '#fed7aa',  // pastel orange
          300: '#fdba74',  // soft orange
          400: '#fb923c',  // bright orange
          500: '#f97316',  // primary brand orange
          600: '#ea580c',  // deep brand orange
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
        darkbg: {
          50: '#1f1f23',
          100: '#1a1a1e',
          200: '#161619',
          DEFAULT: '#0f0f11', // very premium soft dark mode background
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
