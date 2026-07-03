import type { Config } from 'tailwindcss';

/**
 * MatchPoint design tokens.
 * Palette: Green (brand) · White · Dark grey. High-contrast, minimal, premium.
 */
const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/features/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ecfdf3',
          100: '#d1fadf',
          200: '#a6f4c5',
          300: '#6ce9a6',
          400: '#32d583',
          500: '#12b76a', // primary green
          600: '#039855',
          700: '#027a48',
          800: '#05603a',
          900: '#054f31',
        },
        ink: {
          DEFAULT: '#1a1d21', // dark grey (primary text / surfaces)
          50: '#f8f9fa',
          100: '#f1f3f5',
          200: '#e9ecef',
          300: '#dee2e6',
          400: '#adb5bd',
          500: '#868e96',
          600: '#495057',
          700: '#343a40',
          800: '#212529',
          900: '#1a1d21',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 4px 16px rgba(16,24,40,0.06)',
        'card-hover': '0 4px 8px rgba(16,24,40,0.06), 0 12px 32px rgba(16,24,40,0.10)',
        nav: '0 -1px 12px rgba(16,24,40,0.06)',
      },
      maxWidth: {
        app: '430px', // mobile-first canvas
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
