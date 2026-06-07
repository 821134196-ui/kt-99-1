/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        ink: {
          950: "#0b0a1f",
          900: "#12102c",
          800: "#1a1740",
          700: "#25205b",
          600: "#302a70",
        },
        neon: {
          cyan: "#22d3ee",
          cyanDim: "#0891b2",
          amber: "#f59e0b",
          rose: "#ec4899",
          emerald: "#10b981",
          violet: "#a78bfa",
        },
      },
      fontFamily: {
        mono: [
          '"JetBrains Mono"',
          '"Fira Code"',
          '"SF Mono"',
          '"Consolas"',
          "monospace",
        ],
        display: [
          '"Space Grotesk"',
          '"Inter"',
          "system-ui",
          "sans-serif",
        ],
        sans: [
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          "sans-serif",
        ],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(34, 211, 238, 0.25), 0 0 24px -4px rgba(34, 211, 238, 0.35)",
        "glow-rose": "0 0 0 1px rgba(236, 72, 153, 0.25), 0 0 24px -4px rgba(236, 72, 153, 0.3)",
        "glow-amber": "0 0 0 1px rgba(245, 158, 11, 0.25), 0 0 24px -4px rgba(245, 158, 11, 0.3)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 10px 30px -10px rgba(0,0,0,0.5)",
      },
      backgroundImage: {
        "grain":
          "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
        "gradient-border":
          "linear-gradient(135deg, rgba(34,211,238,0.4), rgba(167,139,250,0.3) 50%, rgba(236,72,153,0.35))",
      },
      backgroundSize: {
        "grain": "14px 14px",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "slide-in": "slideIn 0.25s ease-out",
        "fade-in": "fadeIn 0.2s ease-out",
      },
      keyframes: {
        slideIn: {
          "0%": { transform: "translateY(-4px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
