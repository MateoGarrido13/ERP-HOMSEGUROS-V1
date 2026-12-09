import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/resultado",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("../../lib/cotizar", () => ({ cotizadorVehiculo: { cotizar: vi.fn() } }));

import type { PlanCotizado, ResultadoHub } from "../../lib/cotizar/hub";
import type { VistaResultado } from "../../lib/cotizar/resultado";
import type { VehiculoCotizacion } from "../../lib/cotizar/vehiculo";
import { CotizacionProvider } from "./cotizacion-provider";
import { ResultadoCotizacion, VistaResultadoCotizacion } from "./resultado-cotizacion";

const CLIENTE = { id: "c1", nombre: "Andrés Molina", tipoDocumento: "DNI", numeroDocumento: "30123456" };
const VEHICULO: VehiculoCotizacion = {
  patente: "AB123CD",
  marca: "Chevrolet",
  modelo: "Onix 1.2 LT",
  anio: 2021,
  codigoPostal: "7000",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 18400000,
};

const plan = (cambio: Partial<PlanCotizado> = {}): PlanCotizado => ({
  proveedorId: "prov_mercantil_andina",
  prima: 21480,
  moneda: "ARS",
  cobertura: "Responsabilidad civil",
  vigenciaDesde: "2026-12-10",
  vigenciaHasta: "2027-01-10T00:00:00.000Z",
  estimado: false,
  ...cambio,
});
const fallado = (error: string, cambio: Partial<PlanCotizado> = {}) =>
  plan({ prima: 0, cobertura: "", vigenciaDesde: "", vigenciaHasta: "", error, ...cambio });

const vista = (v: VistaResultado) =>
  renderToStaticMarkup(
    <VistaResultadoCotizacion cliente="Andrés Molina" vehiculo={VEHICULO} vista={v} onReintentar={vi.fn()} onVolver={vi.fn()} />,
  );

const hayBoton = (html: string, nombre: string) => new RegExp(`<button[^>]*>${nombre}</button>`).test(html);

const CON_PLANES = (): VistaResultado => ({
  tipo: "con_planes",
  planes: [plan(), plan({ cobertura: "Terceros completo", prima: 38900 })],
});

describe("VistaResultadoCotizacion, partes comunes", () => {
  it.each<[string, VistaResultado]>([
    ["cargando", { tipo: "cargando" }],
    ["con planes", CON_PLANES()],
    ["parcial", { tipo: "parcial", planes: [plan(), fallado("Sin respuesta del proveedor")] }],
    ["error de la compañía", { tipo: "error_compania", planes: [fallado("Localidad no encontrada")] }],
    ["ninguna respondió", { tipo: "ninguna" }],
    ["sin conexión", { tipo: "sin_conexion" }],
  ])("%s: título, cliente, vehículo consultado y «Volver»", (_nombre, v) => {
    const h = vista(v);
    expect(h).toContain("Resultado de la cotización");
    expect(h).toContain("Andrés Molina");
    expect(h).toContain("Vehículo consultado");
    expect(h).toContain("AB123CD · Chevrolet Onix 1.2 LT · 2021");
    expect(h).toContain("Tandil (7000) · Particular · Suma asegurada $ 18.400.000");
    expect(hayBoton(h, "Volver")).toBe(true);
  });
});

describe("estado cargando", () => {
  const h = vista({ tipo: "cargando" });

  it("avisa que consulta y que puede tardar", () => {
    expect(h).toContain("Consultando a las compañías…");
    expect(h).toContain("Puede tardar hasta 30 segundos. No cierres esta pantalla.");
  });

  it("muestra la compañía como «Consultando…» y anuncia el estado a lectores de pantalla", () => {
    expect(h).toContain("Mercantil Andina");
    expect(h).toContain("Consultando…");
    expect(h).toMatch(/role="status"/);
  });

  it("no ofrece «Reintentar» ni muestra planes", () => {
    expect(hayBoton(h, "Reintentar")).toBe(false);
    expect(h).not.toContain("Prima");
  });
});

describe("estado con planes", () => {
  const h = vista(CON_PLANES());

  it("muestra la compañía con la cantidad de planes", () => {
    expect(h).toContain("Mercantil Andina");
    expect(h).toContain("2 planes");
  });

  it("un solo plan dice «1 plan»", () => {
    expect(vista({ tipo: "con_planes", planes: [plan()] })).toContain("1 plan<");
  });

  it("muestra cobertura, prima y vigencia de cada plan", () => {
    for (const texto of ["Responsabilidad civil", "Terceros completo", "$ 21.480", "$ 38.900", "Vigencia 10/12/2026 al 10/01/2027"]) {
      expect(h).toContain(texto);
    }
  });

  it("en escritorio muestra la tabla con sus columnas", () => {
    for (const columna of ["Compañía", "Cobertura", "Prima", "Vigencia desde", "Vigencia hasta"]) expect(h).toContain(columna);
    expect(h).toContain("10/12/2026");
    expect(h).toContain("10/01/2027");
  });

  it("no ofrece «Reintentar» ni muestra avisos de error", () => {
    expect(hayBoton(h, "Reintentar")).toBe(false);
    expect(h).not.toContain("Algunas cotizaciones no llegaron");
    expect(h).not.toContain("Error");
  });

  it("agrupa los planes por compañía", () => {
    const dos = vista({ tipo: "con_planes", planes: [plan(), plan({ proveedorId: "prov_otra", cobertura: "Otra cobertura" })] });
    expect(dos).toContain("Mercantil Andina");
    expect(dos).toContain("prov_otra");
    expect(dos.match(/1 plan</g)).toHaveLength(2);
  });

  it("un plan sin fechas válidas se muestra sin vigencia", () => {
    const h2 = vista({ tipo: "con_planes", planes: [plan({ vigenciaDesde: "", vigenciaHasta: "" })] });
    expect(h2).toContain("Responsabilidad civil");
    expect(h2).not.toContain("Vigencia 10");
  });
});

describe("estado parcial", () => {
  const h = vista({
    tipo: "parcial",
    planes: [plan(), plan({ cobertura: "Terceros completo", prima: 38900 }), fallado("Sin respuesta del proveedor")],
  });

  it("avisa que faltan cotizaciones", () => {
    expect(h).toContain("Algunas cotizaciones no llegaron. Podés ver las que respondieron o reintentar.");
  });

  it("muestra los planes que respondieron y el que falló", () => {
    expect(h).toContain("Responsabilidad civil");
    expect(h).toContain("Terceros completo");
    expect(h).toContain("Un plan no se pudo cotizar. Sin respuesta del proveedor.");
    expect(h).toContain("Error");
  });

  it("ofrece «Reintentar» y «Volver»", () => {
    expect(hayBoton(h, "Reintentar")).toBe(true);
    expect(hayBoton(h, "Volver")).toBe(true);
  });

  it("no muestra el contador de planes (solo el estado con planes lo muestra)", () => {
    expect(h).not.toMatch(/\d+ planes?</);
  });
});

describe("estado error de la compañía", () => {
  const h = vista({ tipo: "error_compania", planes: [fallado("Localidad no encontrada")] });

  it("muestra el motivo que dio la compañía", () => {
    expect(h).toContain("No pudo cotizar. Localidad no encontrada.");
    expect(h).toContain("Mercantil Andina");
    expect(h).toContain("Error");
  });

  it("no muestra el aviso de respuesta parcial ni un contador de planes", () => {
    expect(h).not.toContain("Algunas cotizaciones");
    expect(h).not.toMatch(/\d+ planes?</);
  });

  it("ofrece «Reintentar» y «Volver»", () => {
    expect(hayBoton(h, "Reintentar")).toBe(true);
    expect(hayBoton(h, "Volver")).toBe(true);
  });

  it("no duplica el punto final si el motivo ya lo trae", () => {
    expect(vista({ tipo: "error_compania", planes: [fallado("Localidad no encontrada.")] })).toContain("No pudo cotizar. Localidad no encontrada.<");
  });

  it("sin motivo usa uno genérico", () => {
    expect(vista({ tipo: "error_compania", planes: [fallado("")] })).toContain("No pudo cotizar. Sin respuesta del proveedor.");
  });

  it("el motivo se escapa: no se interpreta como HTML", () => {
    const peligroso = vista({ tipo: "error_compania", planes: [fallado("<img src=x onerror=alert(1)>")] });
    expect(peligroso).not.toContain("<img");
    expect(peligroso).toContain("&lt;img");
  });
});

describe("estado ninguna compañía respondió", () => {
  const h = vista({ tipo: "ninguna" });

  it("avisa y muestra la compañía sin respuesta", () => {
    expect(h).toContain("Ninguna compañía respondió. Probá de nuevo en unos minutos.");
    expect(h).toContain("Mercantil Andina");
    expect(h).toContain("Sin respuesta");
  });

  it("ofrece «Reintentar» y «Volver»", () => {
    expect(hayBoton(h, "Reintentar")).toBe(true);
    expect(hayBoton(h, "Volver")).toBe(true);
  });
});

describe("estado sin conexión o tiempo agotado", () => {
  const h = vista({ tipo: "sin_conexion" });

  it("explica que no se pudo completar la consulta", () => {
    expect(h).toContain("No pudimos completar la consulta. Puede ser la conexión o que se agotó el tiempo de espera. Probá de nuevo.");
  });

  it("ofrece «Reintentar» y «Volver»", () => {
    expect(hayBoton(h, "Reintentar")).toBe(true);
    expect(hayBoton(h, "Volver")).toBe(true);
  });
});

describe("ResultadoCotizacion (con el estado de la cotización)", () => {
  const html = (inicial: { cliente: typeof CLIENTE | null; vehiculo: VehiculoCotizacion | null; resultado?: ResultadoHub }) =>
    renderToStaticMarkup(
      <CotizacionProvider inicial={{ ramo: "automotor", ...inicial }}>
        <ResultadoCotizacion />
      </CotizacionProvider>,
    );

  it("con cliente y vehículo y sin respuesta todavía muestra «cargando»", () => {
    const h = html({ cliente: CLIENTE, vehiculo: VEHICULO });
    expect(h).toContain("Consultando a las compañías…");
    expect(h).toContain("Andrés Molina");
  });

  it("con la respuesta ya guardada la muestra sin volver a consultar", () => {
    const h = html({ cliente: CLIENTE, vehiculo: VEHICULO, resultado: { tipo: "ok", planes: [plan()] } });
    expect(h).toContain("Responsabilidad civil");
    expect(h).not.toContain("Consultando a las compañías…");
  });

  it("sin cliente o sin vehículo no muestra nada (redirige)", () => {
    expect(html({ cliente: null, vehiculo: null })).toBe("");
    expect(html({ cliente: CLIENTE, vehiculo: null })).toBe("");
  });
});
