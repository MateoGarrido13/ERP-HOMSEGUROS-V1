import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { estadoDeOrigenLead, estadoDeTipoAviso, StatusBadge, type EstadoBadge } from "./status-badge";

const ESPERADO: Record<EstadoBadge, string[]> = {
  danger: ["border-danger-border", "bg-danger-bg", "text-danger", "bg-danger-strong"],
  warning: ["border-warning-border", "bg-warning-bg", "text-warning-fg", "bg-warning-dot"],
  info: ["border-info-border", "bg-info-bg", "text-info-fg", "bg-info-dot"],
  success: ["border-success-border", "bg-success-bg", "text-success-fg", "bg-success-dot"],
  neutral: ["border-neutral-border", "bg-neutral-bg", "text-neutral-fg", "bg-neutral-dot"],
};

describe("StatusBadge", () => {
  it.each(Object.keys(ESPERADO) as EstadoBadge[])("estado %s: fondo, borde, texto y punto propios", (estado) => {
    const html = renderToStaticMarkup(<StatusBadge estado={estado}>Etiqueta</StatusBadge>);
    for (const clase of ESPERADO[estado]) expect(html).toContain(clase);
    expect(html).toContain("Etiqueta");
  });

  it("es una píldora con borde, texto de 12 px medium y punto decorativo de size-1.5", () => {
    const html = renderToStaticMarkup(<StatusBadge estado="info">Etiqueta</StatusBadge>);
    expect(html).toContain("rounded-full border px-2 py-0.5 text-xs font-medium");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("size-1.5");
  });

  it("no se encoge ni parte la etiqueta, para que ceda el nombre y no el badge", () => {
    const html = renderToStaticMarkup(<StatusBadge estado="info">Etiqueta</StatusBadge>);
    expect(html).toContain("shrink-0");
    expect(html).toContain("whitespace-nowrap");
  });
});

describe("estado por tipo de aviso y origen de lead (PA-9)", () => {
  it("asigna el estado de cada tipo de aviso", () => {
    expect(estadoDeTipoAviso("pago-rechazado")).toBe("danger");
    expect(estadoDeTipoAviso("cumpleanos")).toBe("info");
    expect(estadoDeTipoAviso("cotizacion-enviada")).toBe("warning");
    expect(estadoDeTipoAviso("enviar-poliza")).toBe("info");
  });

  it("asigna el estado de los orígenes de lead definidos", () => {
    expect(estadoDeOrigenLead("Cotización rechazada")).toBe("danger");
    expect(estadoDeOrigenLead("Póliza eliminada")).toBe("neutral");
  });

  it("un tipo u origen sin estado definido es neutral", () => {
    expect(estadoDeTipoAviso("tipo-nuevo")).toBe("neutral");
    expect(estadoDeOrigenLead("Retiró el bien")).toBe("neutral");
    expect(estadoDeTipoAviso("constructor")).toBe("neutral");
    expect(estadoDeOrigenLead("toString")).toBe("neutral");
  });
});
