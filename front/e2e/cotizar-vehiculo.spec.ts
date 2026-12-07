import { expect, test, type Page } from "@playwright/test";

// ERP-101 (CU-17): cargar el riesgo de Automotor. Corre contra Supabase local con
// el usuario PAS del seed (solo datos de prueba; ver supabase/README.md).
const EMAIL = process.env.E2E_PAS_EMAIL ?? "martin.gomez@hom.com.ar";
const PASSWORD = process.env.E2E_PAS_PASSWORD ?? "Martin2026";

async function iniciarSesion(page: Page) {
  await page.goto("/");
  await page.fill("input[name=email]", EMAIL);
  await page.fill("input[name=password]", PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL(/pendientes/);
}

// Hasta la rebanada 5 ningún enlace lleva a /cotizar/vehiculo, así que se llega
// por el router del cliente: una recarga completa perdería la cotización, que
// vive en memoria.
async function llegarConClienteElegido(page: Page) {
  await page.goto("/cotizar");
  await page.getByText("Automotor").click();
  await page.waitForURL(/asegurado/);
  await page.getByText("Cliente existente").click();
  await page.waitForURL(/existente/);
  await page
    .locator("main a, main button")
    .filter({ hasText: /Andrés|Molina|Usar|Elegir/ })
    .first()
    .click();
  const confirmar = page.getByRole("button", { name: "Confirmar cliente" });
  if (await confirmar.count()) await confirmar.click();
  await page.evaluate(() => (window as unknown as { next: { router: { push(r: string): void } } }).next.router.push("/cotizar/vehiculo"));
  await page.waitForURL(/cotizar\/vehiculo/);
}

async function sinScrollHorizontal(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

test.describe("Cargar el riesgo de Automotor (ERP-101)", () => {
  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page);
  });

  test("sin cliente vuelve a «Datos del asegurado» (CA-1)", async ({ page }) => {
    await page.goto("/cotizar");
    await page.getByText("Automotor").click();
    await page.waitForURL(/asegurado/);
    await page.evaluate(() => (window as unknown as { next: { router: { push(r: string): void } } }).next.router.push("/cotizar/vehiculo"));
    await page.waitForURL(/cotizar\/asegurado/);
  });

  test("patente inválida marca el campo y conserva lo escrito (CA-2)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "ab12c");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("La patente no tiene un formato válido")).toBeVisible();
    await expect(page.locator("input[name=patente]")).toHaveValue("ab12c");
    await expect(page.locator("input[name=patente]")).toHaveAttribute("aria-invalid", "true");
    await sinScrollHorizontal(page);
  });

  test("patente válida precarga marca, modelo y año (CA-3)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "aa111aa");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.locator("input[name=marca]")).toHaveValue("Chevrolet");
    await expect(page.locator("input[name=modelo]")).toHaveValue("Onix 1.2 LT");
    await expect(page.locator("input[name=anio]")).toHaveValue("2021");
    await expect(page.locator("select[name=uso]")).toHaveValue("particular");
    await expect(page.locator("input[name=gnc]")).not.toBeChecked();
    await expect(page.locator("input[name=ceroKm]")).not.toBeChecked();
    await sinScrollHorizontal(page);
  });

  test("datos inválidos marcan todos los errores a la vez (CA-5 a CA-9)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "aa111aa");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.fill("input[name=marca]", "");
    await page.fill("input[name=modelo]", "");
    await page.fill("input[name=anio]", "1975");
    await page.fill("input[name=codigoPostal]", "123");
    await page.fill("input[name=sumaAsegurada]", "50000");
    await page.getByRole("button", { name: "Calcular cotización" }).click();
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(5);
    await expect(page.getByText("El código postal debe tener 4 números")).toBeVisible();
    await expect(page.getByText("La suma asegurada mínima es $100.000")).toBeVisible();
    await expect(page).toHaveURL(/cotizar\/vehiculo/);
  });

  test("cambiar la patente conserva lo corregido y lo cargado (CA-12)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "aa111aa");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.fill("input[name=marca]", "Chevrolet Argentina");
    await page.fill("input[name=codigoPostal]", "1425");
    await page.fill("input[name=sumaAsegurada]", "1500000");
    await page.selectOption("select[name=uso]", "comercial");
    await page.locator("label:has-text('GNC')").click();
    await page.getByRole("button", { name: "Cambiar patente" }).click();
    // Vuelve a la etapa 1 con la patente actual escrita.
    await expect(page.locator("input[name=patente]")).toHaveValue("AA111AA");
    await page.fill("input[name=patente]", "ab123cd");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("AB123CD", { exact: true })).toBeVisible();
    await expect(page.locator("input[name=marca]")).toHaveValue("Chevrolet Argentina");
    await expect(page.locator("input[name=codigoPostal]")).toHaveValue("1425");
    await expect(page.locator("input[name=sumaAsegurada]")).toHaveValue("1500000");
    await expect(page.locator("select[name=uso]")).toHaveValue("comercial");
    await expect(page.locator("input[name=gnc]")).toBeChecked();
    await sinScrollHorizontal(page);
  });

  test("cambiar a una patente inválida marca el error y no pierde lo cargado (CA-12, CA-2)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "aa111aa");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.fill("input[name=codigoPostal]", "1425");
    await page.getByRole("button", { name: "Cambiar patente" }).click();
    await page.fill("input[name=patente]", "ab12c");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("La patente no tiene un formato válido")).toBeVisible();
    await page.fill("input[name=patente]", "ab123cd");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.locator("input[name=codigoPostal]")).toHaveValue("1425");
  });

  test("datos válidos navegan una sola vez aun con doble clic, sin consultar compañías (CA-10)", async ({ page }) => {
    await llegarConClienteElegido(page);
    await page.fill("input[name=patente]", "aa111aa");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.fill("input[name=codigoPostal]", "1425");
    await page.fill("input[name=sumaAsegurada]", "1500000");
    const pedidos: string[] = [];
    page.on("request", (r) => {
      if (["fetch", "xhr"].includes(r.resourceType())) pedidos.push(new URL(r.url()).pathname);
    });
    await page.getByRole("button", { name: "Calcular cotización" }).dblclick();
    await page.waitForURL(/cotizar\/proximo-paso/);
    // Solo la navegación de Next a la pantalla siguiente; nada a compañías ni a la base.
    expect(pedidos.every((p) => p === "/cotizar/proximo-paso")).toBe(true);
  });
});
