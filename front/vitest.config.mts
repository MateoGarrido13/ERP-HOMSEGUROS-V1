import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Los tests de Playwright (e2e/) los corre `npm run e2e`, no vitest.
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
