/** @type {import('tailwindcss').Config} */
module.exports = {
    // `overline` is a Tailwind utility; without this an app's own eyebrow-label class draws a line above the text.
    blocklist: ["overline"],
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      fontFamily: {
        serif: ['Merriweather', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        rw: {
          bg: 'rgb(var(--rw-bg) / <alpha-value>)',
          surface: 'rgb(var(--rw-surface) / <alpha-value>)',
          paper: 'rgb(var(--rw-paper) / <alpha-value>)',
          ink: 'rgb(var(--rw-ink) / <alpha-value>)',
          muted: 'rgb(var(--rw-muted) / <alpha-value>)',
          subtle: 'rgb(var(--rw-subtle) / <alpha-value>)',
          line: 'rgb(var(--rw-line) / <alpha-value>)',
          linesoft: 'rgb(var(--rw-linesoft) / <alpha-value>)',
          moss: 'rgb(var(--rw-moss) / <alpha-value>)',
          mossdark: 'rgb(var(--rw-mossdark) / <alpha-value>)',
          mosslight: 'rgb(var(--rw-mosslight) / <alpha-value>)',
          clay: 'rgb(var(--rw-clay) / <alpha-value>)',
          claydark: 'rgb(var(--rw-claydark) / <alpha-value>)',
          claytint: 'rgb(var(--rw-claytint) / <alpha-value>)',
          ochre: 'rgb(var(--rw-ochre) / <alpha-value>)',
          warnbg: 'rgb(var(--rw-warnbg) / <alpha-value>)',
          warntext: 'rgb(var(--rw-warntext) / <alpha-value>)',
          mapbg: 'rgb(var(--rw-mapbg) / <alpha-value>)',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))'
        }
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0'
          },
          to: {
            height: 'var(--radix-accordion-content-height)'
          }
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)'
          },
          to: {
            height: '0'
          }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
};