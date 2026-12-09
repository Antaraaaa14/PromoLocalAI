/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#111B32',
        secondary: '#192844',
        surface: '#1B2943',
        elevated: '#223351',
        ink: {
          DEFAULT: '#F1F4FF',
          deep: '#0E172C',
          soft: '#223351',
        },
        muted: '#A8B4CD',
        border: '#2B3E63',
        terracotta: {
          DEFAULT: '#536BFF',
          hover: '#687EFF',
          soft: '#22335A',
        },
        peach: {
          DEFAULT: '#8294FF',
          soft: '#213154',
        },
        electric: {
          DEFAULT: '#536BFF',
          secondary: '#8294FF',
          glow: '#687EFF',
        },
        success: {
          DEFAULT: '#34D399',
          soft: '#143835',
        },
        warning: {
          DEFAULT: '#FBBF24',
          soft: '#352B1D',
        },
        error: {
          DEFAULT: '#F87171',
          soft: '#3A212C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 24px -8px rgba(4, 9, 22, 0.55), inset 0 1px 0 rgba(168, 180, 205, 0.08)',
        elevated: '0 18px 42px -10px rgba(4, 9, 22, 0.72), 0 0 24px -4px rgba(83, 107, 255, 0.22)',
        glow: '0 0 28px rgba(83, 107, 255, 0.45)',
      },
    },
  },
  plugins: [],
};
