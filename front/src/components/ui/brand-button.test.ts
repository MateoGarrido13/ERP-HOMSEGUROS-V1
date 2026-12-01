import { describe, expect, it } from "vitest";

import { brandButtonClass } from "./brand-button";

describe("brandButtonClass · dangerGhost", () => {
  const clases = brandButtonClass({ variant: "dangerGhost" }).split(/\s+/);

  it("es un botón sin relleno con el texto en rojo y de 48 px", () => {
    expect(clases).toEqual(expect.arrayContaining(["h-12", "bg-transparent", "text-danger", "border-transparent"]));
  });

  it("al pasar el mouse o presionar toma el fondo suave de danger", () => {
    expect(clases).toEqual(expect.arrayContaining(["hover:bg-danger-bg", "active:bg-danger-bg", "active:border-danger-border"]));
  });

  it("no se confunde con el botón danger sólido", () => {
    const solido = brandButtonClass({ variant: "danger" }).split(/\s+/);
    expect(solido).toContain("bg-danger-strong");
    expect(clases).not.toContain("bg-danger-strong");
  });
});
