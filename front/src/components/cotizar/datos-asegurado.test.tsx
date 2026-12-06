import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/asegurado",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import { CotizacionProvider } from "./cotizacion-provider";
import { DatosAsegurado } from "./datos-asegurado";

const html = () =>
  renderToStaticMarkup(
    <CotizacionProvider inicial={{ ramo: "automotor", cliente: null, vehiculo: null }}>
      <DatosAsegurado />
    </CotizacionProvider>,
  );

describe("DatosAsegurado", () => {
  it("muestra el título, el ramo elegido y la pregunta (CA-4)", () => {
    const h = html();
    expect(h).toContain("Datos del asegurado");
    expect(h).toMatch(/Ramo<\/span>.*Automotor/);
    expect(h).toContain("¿A quién querés asegurar?");
  });

  it("ofrece «Nuevo cliente» y «Cliente existente», cada una hacia su pantalla (CA-4)", () => {
    const h = html();
    expect(h).toMatch(/<a [^>]*href="\/cotizar\/asegurado\/nuevo"[^>]*>.*Nuevo cliente/);
    expect(h).toMatch(/<a [^>]*href="\/cotizar\/asegurado\/existente"[^>]*>.*Cliente existente/);
  });

  it("«‹ Volver» es un enlace a la pantalla de ramos (CA-5)", () => {
    expect(html()).toMatch(/<a [^>]*href="\/cotizar"[^>]*>‹ Volver<\/a>/);
  });

  it("sin ramo elegido no se muestra nada (el proveedor redirige a /cotizar, CA-19)", () => {
    const sinRamo = renderToStaticMarkup(
      <CotizacionProvider>
        <DatosAsegurado />
      </CotizacionProvider>,
    );
    expect(sinRamo).not.toContain("Datos del asegurado");
  });
});
