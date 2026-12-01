import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ verifySession: vi.fn(), redirect: vi.fn() }));

vi.mock("../../../lib/auth/dal", () => ({ verifySession: m.verifySession }));
vi.mock("next/navigation", () => ({
  redirect: m.redirect,
  usePathname: () => "/cotizar",
  useRouter: () => ({ replace: vi.fn() }),
}));

import CotizarLayout from "./layout";

class Redirigido extends Error {}

beforeEach(() => {
  vi.resetAllMocks();
  m.redirect.mockImplementation((ruta: string) => {
    throw new Redirigido(ruta);
  });
});

describe("layout de /cotizar", () => {
  it("el PAS ve el flujo", async () => {
    m.verifySession.mockResolvedValue({ usuarioId: "u1", rol: "pas" });
    const el = await CotizarLayout({ children: <p>contenido</p> });
    expect(el).toBeTruthy();
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it.each(["directivo", "administrativo"] as const)("el rol %s es redirigido a /red (CA-1)", async (rol) => {
    m.verifySession.mockResolvedValue({ usuarioId: "u2", rol });
    await expect(CotizarLayout({ children: <p>contenido</p> })).rejects.toThrow("/red");
    expect(m.redirect).toHaveBeenCalledWith("/red");
  });
});
