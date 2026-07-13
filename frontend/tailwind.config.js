/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#080B11',
          panel: 'rgba(13, 19, 32, 0.55)',
          border: 'rgba(255, 255, 255, 0.08)',
          cyan: '#00F0FF',
          emerald: '#10B981',
          blue: '#1E40AF',
          lightBlue: '#3B82F6',
          red: '#EF4444',
          orange: '#F97316',
          purple: '#8B5CF6',
          text: '#E5E7EB',
          muted: '#9CA3AF'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'cyan-glow': '0 0 15px rgba(0, 240, 255, 0.25)',
        'emerald-glow': '0 0 15px rgba(16, 185, 129, 0.25)',
        'purple-glow': '0 0 15px rgba(139, 92, 246, 0.25)',
        'red-glow': '0 0 15px rgba(239, 68, 68, 0.25)'
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 2s infinite alternate'
      },
      keyframes: {
        glowPulse: {
          '0%': { boxShadow: '0 0 5px rgba(0, 240, 255, 0.1)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 240, 255, 0.4)' }
        }
      }
    },
  },
  plugins: [],
}
