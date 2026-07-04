/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Base surface tones — pure black
        obsidian: '#000000',
        slate: {
          850: '#0a0a0a',
          950: '#000000',
        },
        // Phase / status accent glow colors (kept for back-compat with older pages)
        cyan: {
          glow: '#22d3ee',
        },
        emerald: {
          glow: '#34d399',
        },
        lavender: {
          DEFAULT: '#c4b5fd',
          glow: '#a78bfa',
        },
        rose: {
          glow: '#fb7185',
        },
        amber: {
          glow: '#fbbf24',
        },
        // New signature gradient family — violet -> pink -> orange
        violet: {
          glow: '#8B5CF6',
        },
        fuchsia: {
          glow: '#EC4899',
        },
        flare: {
          glow: '#F97316',
        },
        gold: {
          glow: '#FBBF24',
        },
        mint: {
          glow: '#2DD4BF',
        },
        // Legacy tokens kept so nothing referencing them breaks during transition
        ink: '#e7e9f0',
        paper: '#000000',
        accent: '#8B5CF6',
        // --- Slate redesign tokens (new visual direction, rolling out page by page) ---
        // Flat neutral graphite surfaces, no gradients. One accent color only (clay/amber).
        graphite: {
          950: '#000000',
          900: '#0a0a0b',
          850: '#0f1013',
          800: '#15171a',
          700: '#1f2227',
          600: '#262931',
          500: '#3a3e46',
          400: '#6b6f76',
          300: '#8b8e94',
          200: '#c2c4c8',
          100: '#e8e9eb',
        },
        clay: {
          DEFAULT: '#c98a4b',
          dim: '#a8713c',
          bright: '#d99a5c',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        sans: ['Inter', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      backgroundImage: {
        'mesh-gradient':
          'radial-gradient(circle at 15% 20%, rgba(139,92,246,0.16), transparent 40%), radial-gradient(circle at 85% 15%, rgba(236,72,153,0.14), transparent 45%), radial-gradient(circle at 50% 90%, rgba(249,115,22,0.10), transparent 50%)',
        'signature-gradient': 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 55%, #F97316 100%)',
      },
      boxShadow: {
        'glow-cyan': '0 0 0 1px rgba(34,211,238,0.15), 0 8px 30px -8px rgba(34,211,238,0.35)',
        'glow-emerald': '0 0 0 1px rgba(52,211,153,0.15), 0 8px 30px -8px rgba(52,211,153,0.35)',
        'glow-lavender': '0 0 0 1px rgba(167,139,250,0.15), 0 8px 30px -8px rgba(167,139,250,0.35)',
        'glow-rose': '0 0 0 1px rgba(251,113,133,0.15), 0 8px 30px -8px rgba(251,113,133,0.35)',
        'glow-amber': '0 0 0 1px rgba(251,191,36,0.15), 0 8px 30px -8px rgba(251,191,36,0.35)',
        'glow-violet': '0 0 0 1px rgba(139,92,246,0.18), 0 10px 36px -8px rgba(139,92,246,0.45)',
        'glow-fuchsia': '0 0 0 1px rgba(236,72,153,0.18), 0 10px 36px -8px rgba(236,72,153,0.45)',
        'glow-flare': '0 0 0 1px rgba(249,115,22,0.18), 0 10px 36px -8px rgba(249,115,22,0.45)',
        'glow-gold': '0 0 0 1px rgba(251,191,36,0.18), 0 10px 36px -8px rgba(251,191,36,0.45)',
        'glow-mint': '0 0 0 1px rgba(45,212,191,0.18), 0 10px 36px -8px rgba(45,212,191,0.45)',
        'glow-soft': '0 8px 30px -10px rgba(0,0,0,0.5)',
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        blink: 'blink 4.5s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        blink: {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '95%': { transform: 'scaleY(0.1)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
