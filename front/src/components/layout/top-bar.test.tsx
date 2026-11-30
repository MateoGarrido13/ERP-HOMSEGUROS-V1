import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TopBar } from "./top-bar";

describe("TopBar", () => {
  it("por defecto muestra el logo en una barra de h-14", () => {
    const html = renderToStaticMarkup(<TopBar />);
    expect(html).toContain("h-14");
    expect(html).toContain("<img");
    expect(html).toContain("HOM, Profesionales en Seguros");
  });

  it("con volver muestra el enlace con su etiqueta y no el logo", () => {
    const html = renderToStaticMarkup(<TopBar volver={{ href: "/perfil", etiqueta: "Perfil" }} />);
    expect(html).toContain('href="/perfil"');
    expect(html).toContain("Perfil");
    expect(html).not.toContain("<img");
  });

  it("acepta clases extra, por ejemplo para ocultarla en escritorio", () => {
    expect(renderToStaticMarkup(<TopBar className="lg:hidden" />)).toContain("lg:hidden");
  });
});
