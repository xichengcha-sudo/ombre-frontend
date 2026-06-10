/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 洞穴火光主题配色
        base: '#1a1a1a',
        panel: '#232320',
        surface: '#2d2a26',
        'user-msg': '#2a2824',
        'ai-msg': '#353028',
        'fire-glow': 'rgba(255,160,60,0.08)',
        'text-primary': '#f0e6d3',
        'text-secondary': '#8a8278',
        'text-accent': '#d4a030',
        'text-fire': '#ff9e3b',
        'text-cyan': '#5ec4d9',
        'border-base': '#3d3830',
        'border-active': '#d4a030',
      },
      fontFamily: {
        vt323: ['VT323', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
