import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Checkbox } from "./checkbox";

// El Checkbox reemplazó al checkbox nativo del login. Lo que importa es que
// siga siendo un <input type="checkbox"> real dentro de una etiqueta, con el
// `name` que lee la Server Action (`recordar`): el navegador solo envía ese
// campo cuando está marcado y deja el clic en el texto y el teclado como antes.
function render(props: Parameters<typeof Checkbox>[0]) {
  return renderToStaticMarkup(<Checkbox {...props} />);
}

describe("Checkbox", () => {
  it("es un input de tipo checkbox con el name recibido, dentro de una etiqueta", () => {
    const html = render({ name: "recordar", label: "Recordarme" });

    expect(html).toMatch(/^<label[^>]*>/);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('name="recordar"');
    expect(html).toContain("Recordarme");
    expect(html.indexOf("<input")).toBeGreaterThan(html.indexOf("<label"));
    expect(html.indexOf("</label>")).toBeGreaterThan(html.indexOf("<input"));
  });

  it("llega marcado solo si se pide con defaultChecked o checked", () => {
    expect(render({ name: "recordar", label: "x" })).not.toContain(' checked=""');
    expect(render({ name: "recordar", label: "x", defaultChecked: true })).toContain('checked=""');
    expect(render({ name: "recordar", label: "x", checked: true, onChange: () => {} })).toContain(
      'checked=""',
    );
  });

  it("conserva disabled y deja el tilde como decoración", () => {
    const html = render({ name: "recordar", label: "x", disabled: true });

    expect(html).toContain('disabled=""');
    expect(html).toContain('<svg aria-hidden="true"');
  });

  it("no cambia el tipo del input aunque se intente", () => {
    // @ts-expect-error `type` está excluido de las props a propósito.
    const html = render({ name: "recordar", label: "x", type: "radio" });

    expect(html).not.toContain('type="radio"');
    expect(html).toContain('type="checkbox"');
  });
});
