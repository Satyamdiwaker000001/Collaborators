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
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#b9ddfd',
          300: '#7cc2fb',
          400: '#36a3f7',
          500: '#0c87eb',
          600: '#026bc9',
          700: '#0355a2',
          800: '#074885',
          900: '#0c3d6e',
          950: '#082749',
        },
        // Official Collaborators Brand Palette
        palette: {
          twilight: '#03045e',       /* Deep Twilight */
          brightTeal: '#0077b6',     /* Bright Teal Blue */
          turquoise: '#00b4d8',      /* Turquoise Surf */
          frosted: '#90e0ef',        /* Frosted Blue */
          lightCyan: '#caf0f8',      /* Light Cyan */
        },
      },
    },
  },
  plugins: [],
}

