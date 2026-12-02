import { describe, expect, it } from "vitest";

import { RAMOS } from "./ramos";

describe("ramos de Cotizar", () => {
  it("muestra los 8 ramos del broker, en el orden del diseño (CA-2)", () => {
    expect(RAMOS.map((r) => r.nombre)).toEqual([
      "Automotor",
      "Hogar",
      "Consorcio",
      "Comercio",
      "Accidentes Personales",
      "ART",
      "Responsabilidad Civil",
      "Vida",
    ]);
  });

  it("solo Automotor está habilitado (SUP-2, CA-3)", () => {
    expect(RAMOS.filter((r) => r.habilitado).map((r) => r.nombre)).toEqual(["Automotor"]);
  });

  it("cada ramo tiene un identificador único", () => {
    expect(new Set(RAMOS.map((r) => r.id)).size).toBe(RAMOS.length);
  });
});
