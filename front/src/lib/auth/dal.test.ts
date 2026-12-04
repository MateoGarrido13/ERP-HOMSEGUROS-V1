import { beforeEach, describe, expect, test, vi } from "vitest";

const auth = {
  getUser: vi.fn(),
  signOut: vi.fn(),
};
const consultaUsuario = vi.fn();
const from = vi.fn();
const select = vi.fn();
const eq = vi.fn();

// `redirect` de Next lanza una excepción para cortar el flujo; el mock hace lo mismo.
const redirect = vi.fn((destino: string) => {
  throw new Error(`NEXT_REDIRECT:${destino}`);
});

vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: <T>(fn: T) => fn }));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => redirect(destino),
}));
vi.mock("../supabase/server", () => ({
  createClient: async () => ({
    auth,
    from: (tabla: string) => {
      from(tabla);
      return {
        select: (columnas: string) => {
          select(columnas);
          return {
            eq: (columna: string, valor: string) => {
              eq(columna, valor);
              return { single: consultaUsuario };
            },
          };
        },
      };
    },
  }),
}));

import { getSessionOptional, verifySession } from "./dal";

function sesionAbierta(id = "u-1") {
  auth.getUser.mockResolvedValue({ data: { user: { id } }, error: null });
}

function sinSesion() {
  auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
}

function filaUsuario(rol: string, estado: string) {
  consultaUsuario.mockResolvedValue({ data: { rol, estado }, error: null });
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.signOut.mockResolvedValue({ error: null });
});

describe("verifySession", () => {
  test.each(["pas", "directivo", "administrativo"] as const)(
    "con sesión válida y cuenta activa devuelve el id y el rol (%s)",
    async (rol) => {
      sesionAbierta("u-7");
      filaUsuario(rol, "activo");

      await expect(verifySession()).resolves.toEqual({ usuarioId: "u-7", rol });

      expect(redirect).not.toHaveBeenCalled();
      expect(auth.signOut).not.toHaveBeenCalled();
    },
  );

  test("consulta rol y estado del usuario autenticado, no de otro", async () => {
    sesionAbierta("u-7");
    filaUsuario("pas", "activo");

    await verifySession();

    expect(from).toHaveBeenCalledWith("usuario");
    expect(select).toHaveBeenCalledWith("rol, estado");
    expect(eq).toHaveBeenCalledWith("id", "u-7");
  });

  test("sin sesión redirige a / sin consultar la tabla ni cerrar sesión (ERP-8 CA-8)", async () => {
    sinSesion();

    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/");

    expect(redirect).toHaveBeenCalledWith("/");
    expect(consultaUsuario).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  test("cookie alterada o de sesión inexistente se trata como sin sesión (épica)", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid JWT" },
    });

    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/");
  });

  test("usuario suspendido con sesión abierta: destruye la sesión y redirige a / (épica)", async () => {
    sesionAbierta();
    filaUsuario("pas", "suspendido");

    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/");

    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith("/");
  });

  test("destruye la sesión antes de redirigir", async () => {
    sesionAbierta();
    filaUsuario("pas", "suspendido");
    const orden: string[] = [];
    auth.signOut.mockImplementation(async () => {
      orden.push("signOut");
      return { error: null };
    });
    redirect.mockImplementationOnce((destino: string) => {
      orden.push("redirect");
      throw new Error(`NEXT_REDIRECT:${destino}`);
    });

    await expect(verifySession()).rejects.toThrow();

    expect(orden).toEqual(["signOut", "redirect"]);
  });

  test("sesión válida sin fila en usuario: destruye la sesión y redirige a /", async () => {
    sesionAbierta();
    consultaUsuario.mockResolvedValue({ data: null, error: null });

    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/");

    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });

  test("falla al consultar la tabla usuario: no concede acceso, destruye la sesión y redirige a /", async () => {
    sesionAbierta();
    consultaUsuario.mockResolvedValue({
      data: { rol: "pas", estado: "activo" },
      error: { message: "db down" },
    });

    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/");

    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });
});

describe("getSessionOptional", () => {
  test.each(["pas", "directivo", "administrativo"] as const)(
    "con sesión vigente devuelve el id y el rol para redirigir al inicio sin pedir contraseña (ERP-5 CA-7, %s)",
    async (rol) => {
      sesionAbierta("u-9");
      filaUsuario(rol, "activo");

      await expect(getSessionOptional()).resolves.toEqual({ usuarioId: "u-9", rol });
    },
  );

  test("sin sesión devuelve null y no redirige", async () => {
    sinSesion();

    await expect(getSessionOptional()).resolves.toBeNull();

    expect(redirect).not.toHaveBeenCalled();
    expect(consultaUsuario).not.toHaveBeenCalled();
  });

  test("cuenta suspendida no obtiene sesión (ERP-5 RN-2)", async () => {
    sesionAbierta();
    filaUsuario("pas", "suspendido");

    await expect(getSessionOptional()).resolves.toBeNull();

    expect(redirect).not.toHaveBeenCalled();
  });

  test("sesión válida sin fila en usuario devuelve null", async () => {
    sesionAbierta();
    consultaUsuario.mockResolvedValue({ data: null, error: null });

    await expect(getSessionOptional()).resolves.toBeNull();
  });

  test("falla al consultar la tabla usuario devuelve null", async () => {
    sesionAbierta();
    consultaUsuario.mockResolvedValue({
      data: { rol: "pas", estado: "activo" },
      error: { message: "db down" },
    });

    await expect(getSessionOptional()).resolves.toBeNull();
  });

  test("consulta el usuario autenticado", async () => {
    sesionAbierta("u-9");
    filaUsuario("pas", "activo");

    await getSessionOptional();

    expect(from).toHaveBeenCalledWith("usuario");
    expect(select).toHaveBeenCalledWith("rol, estado");
    expect(eq).toHaveBeenCalledWith("id", "u-9");
  });
});
