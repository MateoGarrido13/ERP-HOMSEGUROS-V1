import { beforeEach, describe, expect, test, vi } from "vitest";

const auth = {
  getUser: vi.fn(),
  getSession: vi.fn(),
  signOut: vi.fn(),
};

vi.mock("server-only", () => ({}));
vi.mock("../supabase/server", () => ({
  createClient: async () => ({ auth }),
}));

import { clearSession, getAccessToken, getAuthUser } from "./session";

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

describe("getAccessToken (ERP-330)", () => {
  test("devuelve el access token cuando el proveedor valida al usuario y hay sesión", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "jwt-abc", user: USUARIO } },
      error: null,
    });

    await expect(getAccessToken()).resolves.toBe("jwt-abc");
  });

  test("no lee la sesión cuando el proveedor no valida al usuario (cookie alterada)", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid JWT" },
    });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "jwt-alterado" } },
      error: null,
    });

    await expect(getAccessToken()).resolves.toBeNull();
    expect(auth.getSession).not.toHaveBeenCalled();
  });

  test("devuelve null sin cookie de sesión", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(getAccessToken()).resolves.toBeNull();
    expect(auth.getSession).not.toHaveBeenCalled();
  });

  test("devuelve null cuando el usuario es válido pero no hay sesión", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

    await expect(getAccessToken()).resolves.toBeNull();
  });

  test("devuelve null cuando leer la sesión falla", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "jwt-abc" } },
      error: { message: "boom" },
    });

    await expect(getAccessToken()).resolves.toBeNull();
  });

  test("devuelve null cuando el token de la sesión es una cadena vacía", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "" } },
      error: null,
    });

    await expect(getAccessToken()).resolves.toBeNull();
  });

  test("devuelve null cuando la sesión pertenece a otro usuario que el validado", async () => {
    auth.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "jwt-ajeno", user: { id: "u-otro" } } },
      error: null,
    });

    await expect(getAccessToken()).resolves.toBeNull();
  });
});
