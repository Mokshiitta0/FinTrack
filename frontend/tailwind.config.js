/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F7F9FC',
        surface: '#FFFFFF',
        primary: '#079B63',
        'primary-dark': '#087A50',
        text: '#18212F',
        muted: '#687386',
        border: '#E8EDF2',
        mint: '#E7F7EF',
        blue: '#3698E8',
        purple: '#9361E8',
        amber: '#F4AE2B',
        danger: '#D93636',
        success: '#078B58',
      },
      borderRadius: {
        card: '16px',
        control: '12px',
      },
      boxShadow: {
        card: '0 6px 18px rgba(24, 33, 47, 0.055)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
