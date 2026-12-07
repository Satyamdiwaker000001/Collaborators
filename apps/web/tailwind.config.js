/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f6f7f4',
          100: '#eef1eb',
          200: '#dbe3dc',
          300: '#b7c9bd',
          400: '#7aa08a',
          500: '#2f664c',
          600: '#234d39',
          700: '#1a3b2c',
          800: '#163326',
          900: '#141c18',
          950: '#0d1411',
        },
        // Official Collaborators Editorial Palette (Campus One inspired)
        palette: {
          twilight: '#163326',       /* Deep Forest */
          brightTeal: '#234d39',     /* Editorial Forest Green */
          turquoise: '#2f664c',      /* Muted Sage Green */
          frosted: '#dbe3dc',        /* Soft Sage Border */
          lightCyan: '#eef1eb',      /* Warm Sage Panel */
        },
      },
    },
  },
  plugins: [],
}

