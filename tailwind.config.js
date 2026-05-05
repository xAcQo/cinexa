/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        netflix: {
          bg: '#141414',
          surface: '#1f1f1f',
          card: '#2a2a2a',
          border: '#333333',
          red: '#e50914',
          text: '#e5e5e5',
          muted: '#757575',
        }
      }
    }
  },
  plugins: []
}
