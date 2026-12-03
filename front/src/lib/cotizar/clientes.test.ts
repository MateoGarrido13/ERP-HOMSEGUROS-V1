import { describe, expect, it } from "vitest";

import { descripcionCliente, normalizarDocumento, type ClienteResumen } from "./clientes";
import { ClientesRepoEjemplo, CLIENTES_EJEMPLO } from "./clientes.ejemplo";

const resumen = (over: Partial<ClienteResumen> = {}): ClienteResumen => ({
  id: "x",
  nombre: "Ana",
  cantidadPolizas: 1,
  ...over,
});

describe("descripcionCliente (CA-11)", () => {
  it("ramo y localidad", () => {
    expect(descripcionCliente(resumen({ ramo: "AU", localidad: "Rosario" }))).toBe("Automotor · Rosario");
  });
  it("solo el ramo si no hay localidad", () => {
    expect(descripcionCliente(resumen({ ramo: "HO" }))).toBe("Hogar");
  });
  it("la cantidad de pólizas si tiene más de una, sin ramo ni localidad", () => {
    expect(descripcionCliente(resumen({ cantidadPolizas: 2, ramo: "AU", localidad: "Rosario" }))).toBe("2 pólizas");
  });
  it("solo la localidad si no tiene póliza", () => {
    expect(descripcionCliente(resumen({ cantidadPolizas: 0, localidad: "Rosario" }))).toBe("Rosario");
  });
});

describe("normalizarDocumento", () => {
  it("DNI y CUIT quedan solo con dígitos", () => {
    expect(normalizarDocumento("DNI", "30.123.456")).toBe("30123456");
    expect(normalizarDocumento("CUIT", "30-71234567-8")).toBe("30712345678");
  });
  it("los demás tipos se recortan y pasan a mayúsculas", () => {
    expect(normalizarDocumento("PASAPORTE", " ab123c ")).toBe("AB123C");
  });
});

describe("ClientesRepoEjemplo", () => {
  const repo = new ClientesRepoEjemplo();

  it("lista los clientes con el resumen y sin datos de contacto (CA-11)", async () => {
    const lista = await repo.listarClientesDelProductor();
    expect(lista).toHaveLength(CLIENTES_EJEMPLO.length);
    expect(lista[0]).toEqual({ id: "c-1", nombre: "Andrés Molina", ramo: "AU", localidad: "Rosario", cantidadPolizas: 1 });
    expect(lista[0]).not.toHaveProperty("email");
  });

  it("devuelve el detalle con documento, email y teléfono, y sin campos de la lista (CA-14)", async () => {
    const detalle = await repo.obtenerCliente("c-1");
    expect(detalle).toEqual({
      id: "c-1",
      nombre: "Andrés Molina",
      tipoDocumento: "DNI",
      numeroDocumento: "30123456",
      email: "andres.molina@ejemplo.com",
      telefono: "+54 9 341 555 0101",
    });
  });

  it("un cliente sin email ni teléfono se devuelve igual (CA-14)", async () => {
    const detalle = await repo.obtenerCliente("c-4");
    expect(detalle?.email).toBeUndefined();
    expect(detalle?.telefono).toBeUndefined();
  });

  it("un id inexistente devuelve null", async () => {
    expect(await repo.obtenerCliente("nope")).toBeNull();
  });

  it("busca por documento normalizado y por tipo", async () => {
    expect((await repo.buscarPorDocumentoEnMiCartera("DNI", "30.123.456"))?.id).toBe("c-1");
    expect(await repo.buscarPorDocumentoEnMiCartera("CUIT", "30123456")).toBeNull();
    expect(await repo.buscarPorDocumentoEnMiCartera("DNI", "99999999")).toBeNull();
  });

  it("una lista vacía es válida (CA-12)", async () => {
    expect(await new ClientesRepoEjemplo([]).listarClientesDelProductor()).toEqual([]);
  });
});
