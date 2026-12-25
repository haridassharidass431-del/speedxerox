/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070D1F',
          900: '#0B132B',
          800: '#132043',
          700: '#1C2E5C',
          600: '#27407A',
        },
        royal: {
          950: '#1D0A3B',
          900: '#2E1065',
          800: '#3B147D',
          700: '#4C1D95',
          600: '#5B21B6',
          500: '#7C3AED',
          100: '#EDE9FE',
          50: '#F5F3FF',
        },
        gold: {
          700: '#8E6A12',
          600: '#B58B1E',
          500: '#D4AF37',
          400: '#E8C65A',
          300: '#F3D982',
          200: '#F8E9B3',
          100: '#FCF5DB',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 20px 50px -12px rgba(11, 19, 43, 0.35)',
        card: '0 10px 30px -10px rgba(46, 16, 101, 0.14)',
        gold: '0 8px 24px -6px rgba(212, 175, 55, 0.4)',
      },
    },
  },
  plugins: [],
};
