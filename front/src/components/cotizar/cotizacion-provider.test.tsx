import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let ruta = "/cotizar";
vi.mock("next/navigation", () => ({
  usePathname: () => ruta,
  useRouter: () => ({ replace: vi.fn() }),
}));

import { CotizacionProvider } from "./cotizacion-provider";

beforeEach(() => {
  ruta = "/cotizar";
});

describe("CotizacionProvider", () => {
  it("en /cotizar muestra el contenido aunque no haya ramo", () => {
    expect(renderToStaticMarkup(<CotizacionProvider><p>ramos</p></CotizacionProvider>)).toContain("ramos");
  });

  it("en una pantalla del flujo sin ramo elegido no muestra el contenido (redirige a /cotizar)", () => {
    ruta = "/cotizar/asegurado";
    expect(renderToStaticMarkup(<CotizacionProvider><p>asegurado</p></CotizacionProvider>)).not.toContain("asegurado");
  });
});
