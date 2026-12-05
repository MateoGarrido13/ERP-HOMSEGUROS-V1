import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ verifySession: vi.fn(), redirect: vi.fn() }));

vi.mock("../../../lib/auth/dal", () => ({ verifySession: m.verifySession }));
vi.mock("next/navigation", () => ({
  redirect: m.redirect,
  usePathname: () => "/cotizar",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import CotizarPage from "./page";

class Redirigido extends Error {}

beforeEach(() => {
  vi.resetAllMocks();
  m.redirect.mockImplementation((ruta: string) => {
    throw new Redirigido(ruta);
  });
});

describe("pantalla Elegí la cobertura", () => {
  it("el PAS ve la pantalla con su título", async () => {
    m.verifySession.mockResolvedValue({ usuarioId: "u1", rol: "pas" });
    const el = await CotizarPage();
    expect(JSON.stringify(el)).toContain("Elegí la cobertura");
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it("el rol de red es redirigido a /red aunque llegue directo a la página", async () => {
    m.verifySession.mockResolvedValue({ usuarioId: "u2", rol: "directivo" });
    await expect(CotizarPage()).rejects.toThrow("/red");
  });
});
