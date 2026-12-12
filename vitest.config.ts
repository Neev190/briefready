import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    // 15 s default timeout; a11y tests override to 30 s individually.
    testTimeout: 15000,
    // Each test file gets its own worker so DOM state from one file
    // (live regions, theme attributes) cannot leak into another.
    pool: "forks",
    poolOptions: {
      forks: {
        isolate: true,
      },
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**"],
      exclude: ["src/main.tsx", "src/vite-env.d.ts"],
    },
  },
});
