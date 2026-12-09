import { describe, expect, it } from "vitest";

import type { PlanCotizado, ResultadoHub } from "./hub";
import { formatearFecha, formatearPrima, formatearVigencia, nombreCompania, vistaDeResultado } from "./resultado";

const plan = (cambio: Partial<PlanCotizado> = {}): PlanCotizado => ({
  proveedorId: "prov_mercantil_andina",
  prima: 21480,
  moneda: "ARS",
  cobertura: "Responsabilidad civil",
  vigenciaDesde: "2026-12-10",
  vigenciaHasta: "2027-01-10",
  estimado: false,
  ...cambio,
});

const fallado = (error: string) => plan({ prima: 0, cobertura: "", vigenciaDesde: "", vigenciaHasta: "", error });

describe("vistaDeResultado (qué estado de Figma corresponde a cada respuesta)", () => {
  it("sin resultado todavía es «cargando»", () => {
    expect(vistaDeResultado(null)).toEqual({ tipo: "cargando" });
  });

  it("todos los planes cotizados es «con planes»", () => {
    const planes = [plan(), plan({ cobertura: "Terceros completo" })];
    expect(vistaDeResultado({ tipo: "ok", planes })).toEqual({ tipo: "con_planes", planes });
  });

  it("planes cotizados y alguno con error es «parcial» y conserva el orden", () => {
    const planes = [plan(), fallado("Sin respuesta del proveedor"), plan({ cobertura: "Terceros completo" })];
    expect(vistaDeResultado({ tipo: "ok", planes })).toEqual({ tipo: "parcial", planes });
  });

  it("todos los planes con error es «error de la compañía»", () => {
    const planes = [fallado("Localidad no encontrada")];
    expect(vistaDeResultado({ tipo: "ok", planes })).toEqual({ tipo: "error_compania", planes });
  });

  it("una lista vacía es «ninguna compañía respondió»", () => {
    expect(vistaDeResultado({ tipo: "ok", planes: [] })).toEqual({ tipo: "ninguna" });
  });

  it("un error del hub es «ninguna compañía respondió»", () => {
    for (const status of [400, 401, 403, 500, 502, 503]) {
      expect(vistaDeResultado({ tipo: "error_hub", status })).toEqual({ tipo: "ninguna" });
    }
  });

  it("timeout y sin conexión son «sin conexión o tiempo agotado»", () => {
    for (const falla of [{ tipo: "timeout" }, { tipo: "sin_conexion" }] as ResultadoHub[]) {
      expect(vistaDeResultado(falla)).toEqual({ tipo: "sin_conexion" });
    }
  });
});

describe("nombreCompania", () => {
  it("traduce el id del proveedor al nombre que se muestra", () => {
    expect(nombreCompania("prov_mercantil_andina")).toBe("Mercantil Andina");
  });

  it("un proveedor desconocido se muestra con su id", () => {
    expect(nombreCompania("prov_nueva")).toBe("prov_nueva");
  });
});

describe("formatearPrima", () => {
  it.each([
    [21480, "ARS", "$ 21.480"],
    [92150, "ARS", "$ 92.150"],
    [1234567, "ARS", "$ 1.234.567"],
    [850, "ARS", "$ 850"],
    [21480.5, "ARS", "$ 21.480,50"],
    [21480.456, "ARS", "$ 21.480,46"],
    [0, "ARS", "$ 0"],
    [38900, "USD", "US$ 38.900"],
  ] as const)("%s %s → %s", (prima, moneda, esperado) => {
    expect(formatearPrima(prima, moneda)).toBe(esperado);
  });
});

describe("formatearFecha", () => {
  it.each([
    ["2026-12-10", "10/12/2026"],
    ["2027-01-10T15:30:00.000Z", "10/01/2027"],
    ["2026-12-10T23:59:59.000Z", "10/12/2026"],
  ])("%s → %s (en UTC, sin correrse por la zona horaria)", (entrada, esperado) => {
    expect(formatearFecha(entrada)).toBe(esperado);
  });

  it.each(["", "no es una fecha", "2026-13-45"])("«%s» no se puede mostrar y devuelve null", (entrada) => {
    expect(formatearFecha(entrada)).toBeNull();
  });
});

describe("formatearVigencia", () => {
  it("muestra el período con las dos fechas", () => {
    expect(formatearVigencia("2026-12-10", "2027-01-10T00:00:00.000Z")).toBe("Vigencia 10/12/2026 al 10/01/2027");
  });

  it("sin una de las fechas válidas no muestra vigencia", () => {
    expect(formatearVigencia("", "2027-01-10")).toBeNull();
    expect(formatearVigencia("2026-12-10", "basura")).toBeNull();
  });
});
