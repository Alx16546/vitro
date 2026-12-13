import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

declare const process: { env?: Record<string, string | undefined> } | undefined;
const host = process?.env?.TAURI_DEV_HOST;

export default defineConfig({
  base: "./",
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**", "**/release/**", "**/launch/**"],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "motion-vendor": ["framer-motion"],
          "i18n-vendor": ["i18next", "react-i18next"],
        },
      },
    },
  },
});
