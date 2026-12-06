import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/proximo-paso",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import { CotizacionProvider } from "./cotizacion-provider";
import { ProximoPaso } from "./proximo-paso";

const html = (cliente: { nombre: string; tipoDocumento: string; numeroDocumento: string } | null) =>
  renderToStaticMarkup(
    <CotizacionProvider inicial={{ ramo: "automotor", cliente, vehiculo: null }}>
      <ProximoPaso />
    </CotizacionProvider>,
  );

describe("ProximoPaso (CA-23)", () => {
  it("muestra el cliente elegido, la leyenda y «Volver»", () => {
    const h = html({ nombre: "Sofía Ruiz", tipoDocumento: "DNI", numeroDocumento: "27456789" });
    expect(h).toContain("Cliente elegido");
    expect(h).toContain("Sofía Ruiz");
    expect(h).toContain("La carga de los datos del auto viene en el próximo paso, que todavía no está disponible.");
    expect(h).toMatch(/<button[^>]*>Volver<\/button>/);
  });

  it("sin cliente no muestra nada (redirige a Datos del asegurado)", () => {
    expect(html(null)).not.toContain("Cliente elegido");
  });
});
