/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
      },
      colors: {
        palette: {
          spaceAngel: '#163E62',    /* Azul marino profundo primario */
          breonneBlue: '#416799',   /* Azul acero medio / bordes */
          calmDay: '#72A7D6',       /* Azul cielo / foco / interactivos */
          bridalWhite: '#F2F1F2',   /* Blanco nupcial / fondos de lectura */
          yorkPlum: '#DAC2EB',      /* Lavanda suave pastel */
          tiffanyStone: '#A5A2DA',  /* Lila azulado suave */
        }
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(22, 62, 98, 0.08), 0 2px 6px -1px rgba(22, 62, 98, 0.04)',
        'card-hover': '0 12px 28px -4px rgba(22, 62, 98, 0.12), 0 4px 10px -2px rgba(22, 62, 98, 0.06)',
        'glass': '0 25px 50px -12px rgba(10, 26, 42, 0.85), 0 0 0 1px rgba(114, 167, 214, 0.25)',
      }
    },
  },
  plugins: [],
}
