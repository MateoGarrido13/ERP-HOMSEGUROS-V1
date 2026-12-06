import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Interruptor } from "./interruptor";

const render = (props: Parameters<typeof Interruptor>[0]) => renderToStaticMarkup(<Interruptor {...props} />);

describe("Interruptor", () => {
  it("es un checkbox real con role switch, el name recibido y su texto, dentro de una etiqueta", () => {
    const html = render({ name: "gnc", label: "GNC" });
    expect(html).toMatch(/^<label[^>]*>/);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('name="gnc"');
    expect(html).toContain("GNC");
  });

  it("refleja checked y disabled", () => {
    expect(render({ label: "0 km", checked: true, onChange: () => {} })).toContain('checked=""');
    expect(render({ label: "0 km", disabled: true })).toContain('disabled=""');
  });

  it("apagado por defecto", () => {
    expect(render({ label: "GNC" })).not.toContain('checked=""');
  });
});
