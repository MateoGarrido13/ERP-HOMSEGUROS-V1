import { describe, expect, it } from "vitest";

import { aDetalle, aResumen, buscarDocumento, type FilaClienteResumen } from "./clientes.mapeo";

const fila = (parcial: Partial<FilaClienteResumen> = {}): FilaClienteResumen => ({
  id: 7,
  nombre: "Ana",
  apellido: "Alvarez",
  tipo_documento_sigla: "DNI",
  numero_documento: "40111222",
  localidad: "Rosario",
  ramo: "AU",
  cantidad_polizas: 1,
  ...parcial,
});

describe("aResumen", () => {
  it("arma nombre y apellido, pasa el id a texto y conserva ramo, localidad y cantidad", () => {
    expect(aResumen(fila())).toEqual({
      id: "7",
      nombre: "Ana Alvarez",
      ramo: "AU",
      localidad: "Rosario",
      cantidadPolizas: 1,
    });
  });

  it("con CUIT usa la razón social, que vive en apellido", () => {
    const r = aResumen(fila({ tipo_documento_sigla: "CUIT", nombre: "-", apellido: "Distribuidora Del Sur S.A." }));
    expect(r.nombre).toBe("Distribuidora Del Sur S.A.");
  });

  it("sin localidad o con ramo vacío o desconocido los deja sin definir", () => {
    expect(aResumen(fila({ localidad: null, ramo: null, cantidad_polizas: 0 }))).toMatchObject({
      localidad: undefined,
      ramo: undefined,
      cantidadPolizas: 0,
    });
    expect(aResumen(fila({ ramo: "XX" })).ramo).toBeUndefined();
    expect(aResumen(fila({ localidad: "  " })).localidad).toBeUndefined();
  });

  it("con varias pólizas el ramo viene vacío y se conserva la cantidad", () => {
    expect(aResumen(fila({ ramo: null, cantidad_polizas: 2 }))).toMatchObject({ ramo: undefined, cantidadPolizas: 2 });
  });
});

describe("aDetalle", () => {
  it("devuelve nombre, documento, email y teléfono", () => {
    expect(
      aDetalle({
        id: 7,
        nombre: "Ana",
        apellido: "Alvarez",
        email: "ana@x.com",
        telefono: "11223344",
        tipo_documento_sigla: "DNI",
        numero_documento: "40111222",
      }),
    ).toEqual({
      id: "7",
      nombre: "Ana Alvarez",
      tipoDocumento: "DNI",
      numeroDocumento: "40111222",
      email: "ana@x.com",
      telefono: "11223344",
    });
  });

  it("si falta el email o el teléfono quedan sin definir (RN-10)", () => {
    const d = aDetalle({
      id: 8,
      nombre: "Beto",
      apellido: "Benitez",
      email: null,
      telefono: "  ",
      tipo_documento_sigla: "DNI",
      numero_documento: "40111333",
    });
    expect(d.email).toBeUndefined();
    expect(d.telefono).toBeUndefined();
  });
});

describe("buscarDocumento", () => {
  const filas = [fila(), fila({ id: 9, tipo_documento_sigla: "CUIT", numero_documento: "30712345678", apellido: "Sur SA" })];

  it("encuentra el documento aunque venga con puntos o guiones (se normaliza)", () => {
    expect(buscarDocumento(filas, "DNI", "40.111.222")?.id).toBe("7");
    expect(buscarDocumento(filas, "CUIT", "30-71234567-8")?.id).toBe("9");
  });

  it("no mezcla tipos de documento con el mismo número", () => {
    expect(buscarDocumento(filas, "CUIT", "40111222")).toBeNull();
  });

  it("devuelve null si no está en la cartera", () => {
    expect(buscarDocumento(filas, "DNI", "99999999")).toBeNull();
    expect(buscarDocumento([], "DNI", "40111222")).toBeNull();
  });
});
