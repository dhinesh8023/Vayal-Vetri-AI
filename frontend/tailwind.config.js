/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#f2f9f4',
          100: '#e0f2e5',
          200: '#c2e5cc',
          300: '#94d0a6',
          400: '#5db478',
          500: '#379656',
          600: '#277842',
          700: '#206036',
          800: '#1c4d2d',
          900: '#183f27',
        },
        harvest: {
          50: '#fefaf0',
          100: '#fdf2d6',
          500: '#d97706',
          600: '#b45309',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
