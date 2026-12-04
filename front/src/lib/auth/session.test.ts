import { beforeEach, describe, expect, test, vi } from "vitest";

const auth = {
  getUser: vi.fn(),
  signOut: vi.fn(),
};

vi.mock("server-only", () => ({}));
vi.mock("../supabase/server", () => ({
  createClient: async () => ({ auth }),
}));

import { clearSession, getAuthUser } from "./session";

const USUARIO = { id: "u-1", email: "pas@hom.com" };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("getAuthUser", () => {
  test("devuelve el usuario cuando el proveedor valida la sesión", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });

    await expect(getAuthUser()).resolves.toEqual(USUARIO);
  });

  test("devuelve null cuando el proveedor responde con error (cookie alterada o de sesión inexistente)", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid JWT" },
    });

    await expect(getAuthUser()).resolves.toBeNull();
  });

  test("devuelve null aunque haya error y también un usuario en la respuesta", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: USUARIO },
      error: { message: "invalid JWT" },
    });

    await expect(getAuthUser()).resolves.toBeNull();
  });

  test("devuelve null cuando no hay error pero tampoco usuario (sin cookie)", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(getAuthUser()).resolves.toBeNull();
  });
});

describe("clearSession", () => {
  test("cierra solo la sesión de este dispositivo (ERP-8 PA-1)", async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await clearSession();

    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  test("termina bien aunque la sesión ya estuviera vencida (ERP-8 CA-7)", async () => {
    auth.signOut.mockResolvedValue({ error: { message: "session not found" } });

    await expect(clearSession()).resolves.toBeUndefined();
  });

  test("es idempotente: ejecutarla dos veces seguidas termina igual (ERP-8)", async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await clearSession();
    await expect(clearSession()).resolves.toBeUndefined();

    expect(auth.signOut).toHaveBeenCalledTimes(2);
  });
});
