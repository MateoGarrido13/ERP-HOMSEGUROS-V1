import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ICONO_RAMO } from "./ramo-icons";
import { RAMOS } from "../../../lib/cotizar/ramos";

describe("íconos de ramo", () => {
  it("hay un ícono para cada ramo", () => {
    expect(Object.keys(ICONO_RAMO).sort()).toEqual(RAMOS.map((r) => r.id).sort());
  });

  it("cada ícono es un SVG decorativo con el color del texto (currentColor)", () => {
    for (const Icono of Object.values(ICONO_RAMO)) {
      const html = renderToStaticMarkup(<Icono />);
      expect(html).toContain("<svg");
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('stroke="currentColor"');
    }
  });

  it("los íconos de ramo son todos distintos entre sí", () => {
    const dibujos = Object.values(ICONO_RAMO).map((Icono) => renderToStaticMarkup(<Icono />));
    expect(new Set(dibujos).size).toBe(dibujos.length);
  });
});
