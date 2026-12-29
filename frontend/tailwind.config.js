export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        surface: {
          950: 'rgb(var(--bg-surface-950) / <alpha-value>)',
          900: 'rgb(var(--bg-surface-900) / <alpha-value>)',
          850: 'rgb(var(--bg-surface-850) / <alpha-value>)',
          800: 'rgb(var(--bg-surface-800) / <alpha-value>)',
          700: 'rgb(var(--bg-surface-700) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--border-line) / <alpha-value>)',
          strong: 'rgb(var(--border-line-strong) / <alpha-value>)',
          subtle: 'rgb(var(--border-line-subtle) / <alpha-value>)',
        },
        ink: 'rgb(var(--text-ink) / <alpha-value>)',
        body: 'rgb(var(--text-body) / <alpha-value>)',
        sub: 'rgb(var(--text-sub) / <alpha-value>)',
        mute: 'rgb(var(--text-mute) / <alpha-value>)',
        signal: {
          DEFAULT: 'rgb(var(--signal) / <alpha-value>)',
          bright: 'rgb(var(--signal-bright) / <alpha-value>)',
          ink: 'rgb(var(--signal-ink) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        panel: 'var(--shadow-panel)',
      },
    },
  },
  plugins: [],
};
