/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        'accent-soft': 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
        'on-accent': '#1c0d05',
        secondary: '#e8c99a',
        'bg-primary': '#0f0c0a',
        'bg-card': '#1a1411',
        'bg-elevated': '#2a211b',
        'text-primary': '#f5f0e8',
        'text-secondary': '#b7aea4',
        border: '#ffffff17',
        success: '#9ccf8f',
        danger: '#ff7b6b',
        late: '#ff9d7a',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: { spring: 'var(--spring)' },
    },
  },
  plugins: [],
};
