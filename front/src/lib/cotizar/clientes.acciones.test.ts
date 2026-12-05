import { beforeEach, describe, expect, it, vi } from "vitest";

const verifySession = vi.fn();
const listar = vi.fn();
const obtener = vi.fn();
const buscar = vi.fn();

vi.mock("../auth/dal", () => ({ verifySession: () => verifySession() }));
vi.mock("./clientes.supabase", () => ({
  ClientesRepoSupabase: class {
    listarClientesDelProductor = listar;
    obtenerCliente = obtener;
    buscarPorDocumentoEnMiCartera = buscar;
  },
}));

import { buscarPorDocumentoAccion, listarClientesAccion, obtenerClienteAccion } from "./clientes.acciones";

beforeEach(() => {
  vi.clearAllMocks();
  verifySession.mockResolvedValue({ usuarioId: "u1", rol: "pas" });
});

describe("acciones de clientes (Server Actions)", () => {
  it("un PAS delega en el repo de Supabase", async () => {
    listar.mockResolvedValue([{ id: "1" }]);
    obtener.mockResolvedValue({ id: "1" });
    buscar.mockResolvedValue(null);

    expect(await listarClientesAccion()).toEqual([{ id: "1" }]);
    expect(await obtenerClienteAccion("1")).toEqual({ id: "1" });
    expect(await buscarPorDocumentoAccion("DNI", "40111222")).toBeNull();
    expect(obtener).toHaveBeenCalledWith("1");
    expect(buscar).toHaveBeenCalledWith("DNI", "40111222");
  });

  it.each(["directivo", "administrativo"])("el rol %s no lee clientes", async (rol) => {
    verifySession.mockResolvedValue({ usuarioId: "u2", rol });
    await expect(listarClientesAccion()).rejects.toThrow("Sin permiso");
    await expect(obtenerClienteAccion("1")).rejects.toThrow("Sin permiso");
    await expect(buscarPorDocumentoAccion("DNI", "40111222")).rejects.toThrow("Sin permiso");
    expect(listar).not.toHaveBeenCalled();
    expect(obtener).not.toHaveBeenCalled();
    expect(buscar).not.toHaveBeenCalled();
  });

  it("sin sesión válida verifySession corta antes de leer", async () => {
    verifySession.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(listarClientesAccion()).rejects.toThrow("NEXT_REDIRECT");
    expect(listar).not.toHaveBeenCalled();
  });

  it("argumentos que no son texto no llegan al repo", async () => {
    expect(await obtenerClienteAccion(5 as unknown as string)).toBeNull();
    expect(await buscarPorDocumentoAccion({} as unknown as string, "1")).toBeNull();
    expect(obtener).not.toHaveBeenCalled();
    expect(buscar).not.toHaveBeenCalled();
  });
});
