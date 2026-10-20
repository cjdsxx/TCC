import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    // Bind mount no Docker Desktop (Windows) não dispara eventos de arquivo
    watch: { usePolling: true },
    proxy: {
      "/api": process.env.API_PROXY ?? "http://localhost:3000",
    },
  },
});
