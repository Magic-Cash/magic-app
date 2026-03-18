/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#FACC15',
        dark: '#020617',
        card: '#0F172A',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shine': 'shine 2s infinite',
        'shimmer': 'shimmer 4s infinite linear',
      },
      keyframes: {
        shine: {
          '100%': { left: '200%' },
        },
        shimmer: {
          '0%': { left: '-100%' },
          '100%': { left: '200%' },
        }
      }
    },
  },
  plugins: [],
}