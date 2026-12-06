import { describe, expect, it, vi } from "vitest";

import { decodificarPatente, procesarPatente, type DecodificadorPatente } from "./decodificador";
import { DecodificadorPatenteEjemplo, VEHICULO_EJEMPLO } from "./decodificador.ejemplo";
import { clientesRepo, decodificador } from "./index";

const doble = (resultado: unknown): DecodificadorPatente => ({
  decodificar: vi.fn().mockResolvedValue(resultado),
});

describe("decodificador de ejemplo (CA-3, SUP-1)", () => {
  it("devuelve el vehículo fijo para una patente válida", async () => {
    expect(await new DecodificadorPatenteEjemplo().decodificar()).toEqual(VEHICULO_EJEMPLO);
  });

  it("es el que usan las pantallas mientras no haya servicio real", async () => {
    expect(await decodificarPatente(decodificador, "aa111aa")).toEqual(VEHICULO_EJEMPLO);
  });

  it("no comparte el objeto entre llamadas", async () => {
    const a = await new DecodificadorPatenteEjemplo().decodificar();
    expect(a).not.toBe(VEHICULO_EJEMPLO);
  });
});

describe("decodificarPatente (CA-3, CA-4)", () => {
  it("normaliza la patente antes de decodificar", async () => {
    const d = doble(VEHICULO_EJEMPLO);
    await decodificarPatente(d, "  aa111aa ");
    expect(d.decodificar).toHaveBeenCalledWith("AA111AA");
  });

  it("devuelve lo que decodificó cuando está completo", async () => {
    expect(await decodificarPatente(doble({ marca: "Ford", modelo: "Fiesta", anio: 2015 }), "AAA111")).toEqual({
      marca: "Ford",
      modelo: "Fiesta",
      anio: 2015,
    });
  });

  it("null del decodificador cuenta como no decodificó", async () => {
    expect(await decodificarPatente(doble(null), "AAA111")).toBeNull();
  });

  it.each([
    ["sin marca", { marca: "", modelo: "Fiesta", anio: 2015 }],
    ["sin modelo", { marca: "Ford", modelo: "  ", anio: 2015 }],
    ["sin año", { marca: "Ford", modelo: "Fiesta" }],
    ["con año que no es entero", { marca: "Ford", modelo: "Fiesta", anio: Number.NaN }],
  ])("un resultado incompleto (%s) cuenta como null", async (_caso, resultado) => {
    expect(await decodificarPatente(doble(resultado), "AAA111")).toBeNull();
  });

  it("una falla del decodificador cuenta como null y no se propaga", async () => {
    const roto: DecodificadorPatente = { decodificar: vi.fn().mockRejectedValue(new Error("timeout")) };
    expect(await decodificarPatente(roto, "AAA111")).toBeNull();
  });
});

describe("procesarPatente (CA-2, CA-3, CA-4)", () => {
  it.each(["ab12c", "AAA-111", ""])("%j con formato inválido no llama al decodificador (RN-2)", async (patente) => {
    const d = doble(VEHICULO_EJEMPLO);
    expect(await procesarPatente(d, patente)).toEqual({ tipo: "invalida" });
    expect(d.decodificar).not.toHaveBeenCalled();
  });

  it("con patente válida decodifica y devuelve la patente normalizada", async () => {
    expect(await procesarPatente(doble(VEHICULO_EJEMPLO), "aa111aa")).toEqual({
      tipo: "decodificada",
      patente: "AA111AA",
      decodificado: VEHICULO_EJEMPLO,
    });
  });

  it("si el decodificador devuelve null sigue a la etapa 2 con los datos vacíos", async () => {
    expect(await procesarPatente(doble(null), "AAA111")).toEqual({ tipo: "decodificada", patente: "AAA111", decodificado: null });
  });

  it("si el decodificador falla sigue igual, sin error", async () => {
    const roto: DecodificadorPatente = { decodificar: vi.fn().mockRejectedValue(new Error("timeout")) };
    expect(await procesarPatente(roto, "AAA111")).toEqual({ tipo: "decodificada", patente: "AAA111", decodificado: null });
  });

  it("espera al decodificador: mientras la promesa está pendiente no hay resultado", async () => {
    let resolver!: (v: unknown) => void;
    const lento: DecodificadorPatente = { decodificar: () => new Promise((r) => (resolver = r)) as never };
    let listo = false;
    const pendiente = procesarPatente(lento, "AAA111").then((r) => {
      listo = true;
      return r;
    });
    await Promise.resolve();
    expect(listo).toBe(false);
    resolver(VEHICULO_EJEMPLO);
    expect((await pendiente).tipo).toBe("decodificada");
  });
});

describe("punto único de entrada", () => {
  it("clientesRepo sigue exportándose", () => {
    expect(typeof clientesRepo.listarClientesDelProductor).toBe("function");
  });
});
