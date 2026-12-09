import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  // Los tests comparten una base local con datos sembrados: un solo worker evita
  // que escritorio y mobile se pisen al sembrar y limpiar.
  workers: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Evidencia de la política (docs/politica-evidencia.md): trace, video y captura
    // siempre activos. Genera artefactos pesados a propósito. Si el CI se vuelve lento,
    // bajar a "retain-on-failure".
    trace: "on",
    video: "on",
    screenshot: "on",
    // Para grabar videos legibles: `E2E_SLOWMO=600 npm run e2e -- <spec> --timeout=120000`.
    // Sin la variable no hay demora, así que el CI no se vuelve lento.
    launchOptions: { slowMo: Number(process.env.E2E_SLOWMO ?? 0) },
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
