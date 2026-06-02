/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        mystic: '#0f0a1e',
        'mystic-mid': '#1a0f3c',
        'mystic-card': '#1e1b4b',
      },
      animation: {
        'wave-bar': 'waveBar 1.2s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite alternate',
        'pulse-ring': 'pulseRing 1.5s ease-out infinite',
      },
      keyframes: {
        waveBar: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        twinkle: {
          from: { opacity: '0.2' },
          to: { opacity: '0.9' },
        },
        pulseRing: {
          '0%': { transform: 'scale(1)', opacity: '0.6' },
          '100%': { transform: 'scale(1.8)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}
