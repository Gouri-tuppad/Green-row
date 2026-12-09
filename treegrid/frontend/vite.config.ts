import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the browser calls /api/... and Vite forwards it to the FastAPI backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:8000", changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, "") },
    },
  },
});
