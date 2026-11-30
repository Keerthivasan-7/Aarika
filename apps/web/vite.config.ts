import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
const path = (value: string) => fileURLToPath(new URL(value, import.meta.url));
export default defineConfig({
  root: path("./"),
  plugins: [react(), tailwind()],
  server: { host: "localhost", proxy: { "/api": "http://localhost:3000" } },
  build: { outDir: path("../../dist/web"), emptyOutDir: true },
});
