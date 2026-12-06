/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        teal: {
          950: '#062c2e',
          900: '#0f4c4f',
          800: '#115e59',
          700: '#0f766e',
          600: '#0d9488',
          500: '#14b8a6',
          100: '#ccfbf1',
          50: '#f0fdfa',
        },
        navy: {
          950: '#0a1628',
          900: '#0f172a',
          800: '#1e293b',
        },
      },
    },
  },
  plugins: [],
};
