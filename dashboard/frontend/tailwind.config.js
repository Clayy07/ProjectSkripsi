/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Bolt.new deep indigo palette
        'bg-deep': '#0a0a0f',
        'bg-card': '#111117',
        'bg-elevated': '#17171d',
        'bg-input': '#1e1e24',
        'border-primary': '#2c2c30',
        'border-subtle': '#23232a',
        'text-primary': '#f9f6f9',
        'text-secondary': '#a4a3ac',
        'text-tertiary': '#73737b',
        brand: '#148cfc',
        'brand-hover': '#3aa0ff',
        'brand-light': '#7fbcf6',
        'brand-surface': '#14448c',
        'brand-subtle': 'rgba(43, 166, 255, 0.1)',
        success: '#5af78e',
        danger: '#ff5c57',
        warning: '#f3d040',
        teal: '#02b8cc',
        violet: '#6366f1',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'btn': '24px',
        'card': '16px',
        'card-sm': '12px',
        'input': '12px',
        'pill': '9999px',
      },
      boxShadow: {
        'brand-glow': '0 0 20px rgba(20, 140, 252, 0.25)',
        'brand-glow-lg': '0 0 40px rgba(20, 140, 252, 0.20)',
        'card-hover': '0 8px 32px rgba(0, 0, 0, 0.3)',
      },
      maxWidth: {
        'page': '1200px',
        'content': '638px',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
