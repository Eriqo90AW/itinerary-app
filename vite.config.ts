import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// Trippie only uses local, expression-free SVG animations.
export default defineConfig({
  server: { host: "0.0.0.0" },
  plugins: [react(), tailwind()],
  resolve: {
    alias: [
      {
        find: /^lottie-web(?:\/build\/player\/lottie_svg\.js)?$/,
        replacement: "lottie-web/build/player/lottie_light.js",
      },
    ],
  },
});
