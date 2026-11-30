import { describe, expect, it } from "vitest";

import { claseCampo } from "./field-style";

describe("claseCampo", () => {
  it("lleva los estados del Figma: hover, foco con halo y deshabilitado", () => {
    const c = claseCampo(false);
    for (const k of ["h-10", "rounded-md", "border-field", "hover:border-hint", "focus:border-focus", "focus:ring-4", "focus:ring-focus/35", "disabled:bg-disabled", "disabled:text-disabled-fg"]) {
      expect(c).toContain(k);
    }
    expect(c).not.toContain("border-danger-strong");
  });

  it("con error cambia borde, hover, foco y halo a danger", () => {
    const c = claseCampo(true);
    expect(c).toContain("border-danger-strong");
    expect(c).toContain("hover:border-danger-strong");
    expect(c).toContain("focus:border-danger-strong");
    expect(c).toContain("focus:ring-danger-strong/35");
    expect(c).not.toContain("focus:ring-focus/35");
  });

  it("suma las clases extra y deja que una pise a la base", () => {
    const c = claseCampo(false, "w-24 shrink-0", "h-12");
    expect(c).toContain("w-24 shrink-0");
    expect(c).toContain("h-12");
    expect(c).not.toContain("h-10");
  });
});
