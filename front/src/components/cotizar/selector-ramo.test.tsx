import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import { CotizacionProvider } from "./cotizacion-provider";
import { SelectorRamo } from "./selector-ramo";

const html = () =>
  renderToStaticMarkup(
    <CotizacionProvider>
      <SelectorRamo />
    </CotizacionProvider>,
  );

describe("SelectorRamo", () => {
  it("muestra los 8 ramos (CA-2)", () => {
    const h = html();
    for (const nombre of ["Automotor", "Hogar", "Consorcio", "Comercio", "Accidentes Personales", "ART", "Responsabilidad Civil", "Vida"]) {
      expect(h).toContain(nombre);
    }
  });

  it("Automotor es un botón operable, sin etiqueta ni aria-disabled (CA-3)", () => {
    const h = html();
    const botones = h.match(/<button[^>]*>.*?<\/button>/g) ?? [];
    expect(botones).toHaveLength(1);
    expect(botones[0]).toContain("Automotor");
    expect(botones[0]).not.toContain("aria-disabled");
    expect(botones[0]).not.toContain("Próximamente");
  });

  it("los otros 7 ramos están deshabilitados, con la etiqueta «Próximamente» y sin ser botón ni enlace (CA-3)", () => {
    const h = html();
    expect(h.match(/aria-disabled="true"/g)).toHaveLength(7);
    expect(h.match(/Próximamente/g)).toHaveLength(7);
    expect(h).not.toContain("<a ");
  });

  it("cada ramo lleva su ícono: celeste de la app en el habilitado y apagado en los demás", () => {
    const h = html();
    expect(h.match(/<svg/g)).toHaveLength(8);
    expect(h.match(/text-primary/g)).toHaveLength(1);
    expect(h.match(/text-disabled-fg/g)?.length).toBeGreaterThanOrEqual(7);
  });

  it("en escritorio las tarjetas crecen con medidas estándar de Tailwind (padding 24, recuadro de ícono de 48, texto de 16)", () => {
    const h = html();
    expect(h.match(/lg:p-6/g)).toHaveLength(8);
    expect(h.match(/lg:size-12/g)).toHaveLength(8);
    expect(h.match(/lg:size-6/g)).toHaveLength(8);
    expect(h.match(/lg:text-base/g)).toHaveLength(8);
  });

  it("grilla de 2 columnas en mobile y de 4 desde escritorio", () => {
    const h = html();
    expect(h).toContain("grid-cols-2");
    expect(h).toContain("lg:grid-cols-4");
  });
});
