// E2E de ERP-89 rebanada 4b-2: «Elegí el cliente» y chequeo de documento duplicado
// con la base real. Cubre CA-11, CA-14, CA-15 y CA-25 desde el navegador.
// Requiere Supabase local levantado y front/.env.local (ver supabase/README.md).
import { expect, test, type Page } from "@playwright/test";
import { DIRECTIVO, DNI_COMPARTIDO, DNI_SOLO_B, limpiar, PAS_A, PAS_B, PASSWORD, sembrar } from "./support/datos";

test.beforeAll(async () => {
  await sembrar();
});
test.afterAll(async () => {
  await limpiar();
});

async function entrar(page: Page, email: string) {
  await page.goto("/");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.getByRole("button", { name: /ingresar|iniciar/i }).click();
  await expect(page).not.toHaveURL(/\/$/);
}

async function aClienteExistente(page: Page) {
  await page.goto("/cotizar");
  await page.getByRole("button", { name: /Automotor/ }).click();
  await page.getByRole("link", { name: "Cliente existente" }).click();
}

async function aNuevoCliente(page: Page) {
  await page.goto("/cotizar");
  await page.getByRole("button", { name: /Automotor/ }).click();
  await page.getByRole("link", { name: "Nuevo cliente" }).click();
}

async function cargarFormulario(page: Page, dni: string) {
  await page.getByLabel("Tipo de documento").selectOption("DNI");
  await page.getByLabel("Número de documento").fill(dni);
  await page.getByLabel("Nombre").fill("Pru");
  await page.getByLabel("Apellido").fill("Eba");
  await page.getByLabel("Email").fill("pru@eba.com");
  await page.getByLabel("Teléfono").fill("3415550101");
  await page.getByRole("button", { name: "Cotizar ahora" }).click();
}

test("CA-11 y CA-25: cada PAS ve solo sus clientes, con ramo, localidad y cantidad", async ({ page }) => {
  await entrar(page, PAS_A);
  await aClienteExistente(page);
  const main = page.locator("main").last();
  await expect(main.getByText("Unoa")).toBeVisible();
  await expect(main).toContainText(/Ana Unoa[\s\S]*Automotor · Rosario/);
  await expect(main).toContainText(/Bruno Unob[\s\S]*2 pólizas/);
  await expect(main).not.toContainText(/Dosa|Dosb|Carla|Dario/);
});

test("CA-25: el otro PAS ve lo suyo y nada del primero", async ({ page }) => {
  await entrar(page, PAS_B);
  await aClienteExistente(page);
  const main = page.locator("main").last();
  await expect(main).toContainText(/Carla Dosa[\s\S]*Hogar · Salta/);
  await expect(main).not.toContainText(/Unoa|Unob|Ana|Bruno/);
});

test("CA-14: elegir un cliente carga sus datos y marca el teléfono faltante", async ({ page }) => {
  await entrar(page, PAS_A);
  await aClienteExistente(page);
  await page.getByText("Bruno Unob").click();
  await page.goBack();
  const main = page.locator("main").last();
  await expect(main).toContainText("Bruno");
  await expect(main).toContainText("No cargado");
});

test("CA-15: un documento que ya tiene el PAS avisa y ofrece usar ese cliente", async ({ page }) => {
  await entrar(page, PAS_A);
  await aNuevoCliente(page);
  await cargarFormulario(page, DNI_COMPARTIDO);
  await expect(page.getByText("Ya tenés un cliente con este documento")).toBeVisible();
  const main = page.locator("main").last();
  await expect(main).toContainText("Ana Unoa");
  await expect(main).not.toContainText("Carla");
  await expect(page.getByRole("button", { name: "Usar este cliente" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Corregir documento" })).toBeVisible();
});

test("CA-25: un documento que solo tiene otro PAS no avisa y avanza", async ({ page }) => {
  await entrar(page, PAS_A);
  await aNuevoCliente(page);
  await cargarFormulario(page, DNI_SOLO_B);
  await expect(page).toHaveURL(/cotizar\/vehiculo/);
});

test("CA-25: un rol que no es PAS no entra a cotizar", async ({ page }) => {
  await entrar(page, DIRECTIVO);
  await page.goto("/cotizar");
  await expect(page).toHaveURL(/\/red/);
});
