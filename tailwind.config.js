/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        clinical: {
          canvas: '#F6F8FA',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          navy: '#0F2942',
          'navy-soft': '#1B3B5A',
          teal: '#0D7377',
          'teal-hover': '#09585B',
          slate: '#475569',
          ok: '#15803D',
          warn: '#B45309',
          crit: '#B91C1C',
        },
      },
    },
  },
  plugins: [],
};
