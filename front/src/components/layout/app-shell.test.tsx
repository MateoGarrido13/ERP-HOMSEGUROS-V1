import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/pendientes" }));
vi.mock("next/image", () => ({ default: () => null }));

import { AppShell } from "./app-shell";

describe("AppShell: menú por rol", () => {
  it("el PAS ve Cotizar (primero), Pendientes y Perfil", () => {
    const html = renderToStaticMarkup(<AppShell rol="pas"><p /></AppShell>);
    expect(html).toContain('href="/cotizar"');
    expect(html.indexOf('href="/cotizar"')).toBeLessThan(html.indexOf('href="/pendientes"'));
    expect(html).toContain('href="/pendientes"');
    expect(html).toContain('href="/perfil"');
  });

  it("en Cotizar la barra de escritorio muestra la sección también en /cotizar/... (Figma: «Cotizar», sin «‹ Cotizar»)", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({ usePathname: () => "/cotizar/asegurado" }));
    const { AppShell: Shell } = await import("./app-shell");
    const html = renderToStaticMarkup(<Shell rol="pas"><p /></Shell>);
    expect(html).toMatch(/hidden px-8 pt-6[^>]*>Cotizar</);
    vi.doUnmock("next/navigation");
  });

  it.each(["directivo", "administrativo"] as const)("el rol %s no ve Cotizar", (rol) => {
    const html = renderToStaticMarkup(<AppShell rol={rol}><p /></AppShell>);
    expect(html).not.toContain('href="/cotizar"');
    expect(html).toContain('href="/red"');
    expect(html).toContain('href="/perfil"');
  });
});
