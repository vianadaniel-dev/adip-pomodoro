import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      colors: {
        adip: {
          indigo: '#1E1B4B',
          'indigo-ring': '#4338CA',
          terracotta: '#F97316',
          'terracotta-hover': '#EA580C',
          pink: '#EC4899',
          sage: '#10B981',
          'sage-hover': '#059669',
          sky: '#0EA5E9',
          'sky-hover': '#0284C7',
          'dark-focus': '#0B0A1A',
          'dark-short': '#071512',
          'dark-long': '#08121E',
        },
      },
    },
  },
  plugins: [],
};

export default config;
