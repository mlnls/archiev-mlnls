import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist/public", sourcemap: false },
  server: { proxy: { "/api": process.env.GAME_DEV_SERVER ?? "http://localhost:4300" } },
  test: { environment: "node" },
});
