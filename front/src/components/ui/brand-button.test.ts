import { describe, expect, it } from "vitest";

import { brandButtonClass, linkAsSecondaryButtonClass } from "./brand-button";

// El enlace «Cambiar contraseña» copia a mano el estilo del botón `secondary`
// desde `lg`. Este test avisa si uno cambia y el otro no.
describe("linkAsSecondaryButtonClass", () => {
  const secondary = brandButtonClass({ variant: "secondary" }).split(/\s+/);
  const enlace = linkAsSecondaryButtonClass.split(/\s+/);

  it.each(["h-12", "rounded-full", "border", "border-field", "text-title", "font-medium", "hover:bg-line-subtle", "active:bg-line"])(
    "desde lg repite `%s` del botón secundario",
    (clase) => {
      expect(secondary).toContain(clase);
      expect(enlace).toContain(`lg:${clase}`);
    },
  );

  it("en mobile sigue siendo un enlace de texto", () => {
    expect(enlace).toEqual(expect.arrayContaining(["text-link", "underline"]));
    expect(enlace).not.toContain("h-12");
  });
});
