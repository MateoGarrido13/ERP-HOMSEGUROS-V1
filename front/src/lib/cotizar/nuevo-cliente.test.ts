import { afterEach, describe, expect, it, vi } from "vitest";

import type { ClientesRepo } from "./clientes";
import { ClientesRepoEjemplo } from "./clientes.ejemplo";
import { enviarClienteNuevo } from "./nuevo-cliente";
import { FORMULARIO_VACIO, type DatosFormularioCliente } from "./validaciones";

const DATOS: DatosFormularioCliente = {
  ...FORMULARIO_VACIO,
  tipoDocumento: "DNI",
  numeroDocumento: "11.222.333",
  nombre: " Ana ",
  apellido: "Pérez",
  email: "ana@correo.com",
  telefono: "3415550101",
};

const repoQue = (buscar: ClientesRepo["buscarPorDocumentoEnMiCartera"]): ClientesRepo => ({
  listarClientesDelProductor: async () => [],
  obtenerCliente: async () => null,
  buscarPorDocumentoEnMiCartera: buscar,
});

afterEach(() => vi.unstubAllGlobals());

describe("enviarClienteNuevo", () => {
  it("datos inválidos: no consulta y devuelve los errores (CA-8)", async () => {
    const buscar = vi.fn();
    const r = await enviarClienteNuevo({ ...DATOS, email: "x" }, repoQue(buscar));
    expect(r).toEqual({ tipo: "invalido", errores: { email: "Ingresá un email válido" } });
    expect(buscar).not.toHaveBeenCalled();
  });

  it("documento libre: cliente nuevo con el documento normalizado y sin id (CA-9)", async () => {
    const buscar = vi.fn().mockResolvedValue(null);
    const r = await enviarClienteNuevo(DATOS, repoQue(buscar));
    expect(buscar).toHaveBeenCalledWith("DNI", "11222333");
    expect(r).toEqual({
      tipo: "listo",
      cliente: { nombre: "Ana Pérez", tipoDocumento: "DNI", numeroDocumento: "11222333", email: "ana@correo.com", telefono: "3415550101" },
    });
  });

  it("documento del mismo PAS, escrito con puntos: avisa y no crea nada (CA-15)", async () => {
    const r = await enviarClienteNuevo({ ...DATOS, numeroDocumento: "30.123.456" }, new ClientesRepoEjemplo());
    expect(r).toMatchObject({ tipo: "duplicado", cliente: { id: "c-1", nombre: "Andrés Molina" } });
  });

  it("falla la consulta: no avanza ni asume que está libre (CA-18)", async () => {
    const r = await enviarClienteNuevo(DATOS, repoQue(() => Promise.reject(new Error("boom"))));
    expect(r).toEqual({ tipo: "falla" });
  });

  it("sin conexión: lo informa, antes de consultar o si la consulta falla", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const buscar = vi.fn();
    expect(await enviarClienteNuevo(DATOS, repoQue(buscar))).toEqual({ tipo: "sinConexion" });
    expect(buscar).not.toHaveBeenCalled();
  });
});
