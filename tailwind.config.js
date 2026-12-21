/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './en/index.html', './scripts/build-newsletter.js'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF7F2',
        creamDark: '#F2ECE1',
        sage: { DEFAULT: '#7D9D8B', light: '#EBF2EE', dark: '#5B7868' },
        blush: { DEFAULT: '#E2A59B', light: '#FBF0EE', dark: '#C47D72' },
        cocoa: { DEFAULT: '#332E2C', muted: '#665E5A' }
      },
      fontFamily: {
        serif: ['Lora', 'Georgia', 'serif'],
        sans: ['Nunito', 'system-ui', 'sans-serif']
      }
    }
  }
};
