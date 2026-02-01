/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Paleta principal de AnimeHaus
        anime: {
          primary: '#1e3a8a',      // Azul marino profundo
          secondary: '#f97316',    // Naranja vibrante
          accent: '#eab308',       // Amarillo dorado
          dark: '#0f172a',         // Azul muy oscuro
          light: '#f8fafc',        // Blanco suave
        },
        // Paleta temática One Piece (parchment / gold / seal)
        onepiece: {
          parchment: '#fdf1dc',    // Fondo pergamino claro
          parchmentDeep: '#f5e2be',// Variante más oscura para bordes / sombras
          goldFrame: '#c9a227',    // Dorado marco
            goldLight: '#e5c34f',  // Resalte dorado
          sealRed: '#b22222',      // Rojo sello
          burn: '#7a4b15',         // Quemado borde
          ink: '#3b2816',          // Texto principal poster
          inkLight: '#6f4b27',     // Texto secundario
        },
        // Colores para juegos específicos
        grid: {
          correct: '#22c55e',      // Verde éxito
          partial: '#eab308',      // Amarillo parcial
          incorrect: '#ef4444',    // Rojo error
        },
        wordle: {
          correct: '#22c55e',      // Verde - letra correcta y posición
          present: '#eab308',      // Amarillo - letra presente
          absent: '#6b7280',       // Gris - letra no presente
        },
        // Esquema de colores estándar (shadcn/ui)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-in-out",
        "slide-in": "slide-in 0.3s ease-out",
        "bounce-gentle": "bounce-gentle 1s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(0)" },
        },
        "bounce-gentle": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-5px)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 5px rgba(234, 179, 8, 0.5)" },
          "50%": { boxShadow: "0 0 20px rgba(234, 179, 8, 0.8)" },
        },
      },
      fontFamily: {
        'anime': ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'hero': ['4rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        'title': ['2.5rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      aspectRatio: {
        'character': '3/4',  // Para cards de personajes
        'game': '16/9',      // Para previews de juegos
      },
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
    require("tailwindcss-animate"),
  ],
}
