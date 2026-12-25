import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// Custom domain served at the root (rakibulx33.me), so base stays "/".
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The ball's small picture is used many times over; inlining it would repeat it in the HTML each time.
  build: { assetsInlineLimit: 0 },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
