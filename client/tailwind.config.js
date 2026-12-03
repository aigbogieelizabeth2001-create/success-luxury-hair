/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#FBF7F0',
        surface: '#F4EBDD',
        surface2: '#EADCC6',
        ink: '#2B2118',
        muted: '#7A6A58',
        accent: '#8B6A33',
        accentDeep: '#6E4B1F',
        gold: '#B8862E',
        line: '#E2D4BC',
      },
      fontFamily: {
        script: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
