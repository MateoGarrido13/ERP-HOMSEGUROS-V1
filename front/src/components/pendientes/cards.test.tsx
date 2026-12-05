import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Aviso, Lead } from "../../lib/pendientes/types";
import { LeadCard } from "./lead-card";
import { NoticeCard } from "./notice-card";

const AVISO: Aviso = {
  id: "a1",
  tipo: "pago-rechazado",
  cobertura: "Hogar",
  fechaImportancia: "2026-11-05",
  cliente: { apellido: "González", nombre: "María" },
  numeroPoliza: "HO-123",
};

const LEAD: Lead = {
  id: "l1",
  origen: "Póliza eliminada",
  clienteNombre: "Andrés Molina",
  ramo: "Automotor",
  descripcion: "Se eliminó la póliza.\nQuiere cotizar.",
  actualizadoEn: "2026-10-28",
};

const noop = () => {};

describe("NoticeCard", () => {
  it("cerrada: nombre y badge del tipo en la misma fila, datos de ERP-17 y chevron sin girar", () => {
    const html = renderToStaticMarkup(<NoticeCard aviso={AVISO} abierta={false} onToggle={noop} />);
    expect(html).toContain("Cliente: González, María");
    expect(html).toContain("Pago rechazado");
    expect(html).toContain("border-danger-border bg-danger-bg");
    expect(html).toContain("N póliza: HO-123");
    expect(html).toContain("Hogar");
    expect(html).toContain("Fecha de importancia: 05/11/2026");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("rotate-90");
    expect(html).not.toContain("<dl");
  });

  it("abierta: el chevron gira y el detalle es una tarjeta de datos enlazada con aria-controls", () => {
    const html = renderToStaticMarkup(<NoticeCard aviso={AVISO} abierta onToggle={noop} />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("rotate-90");
    expect(html).toContain('aria-controls="aviso-a1"');
    expect(html).toContain('<dl id="aviso-a1"');
    for (const etiqueta of ["Cliente", "N póliza", "Cobertura", "Tipo", "Fecha de importancia"]) {
      expect(html).toContain(`>${etiqueta}</dt>`);
    }
  });

  it("el color del badge sigue al tipo (PA-9)", () => {
    const de = (tipo: Aviso["tipo"]) => renderToStaticMarkup(<NoticeCard aviso={{ ...AVISO, tipo }} abierta={false} onToggle={noop} />);
    expect(de("cotizacion-enviada")).toContain("bg-warning-bg");
    expect(de("cumpleanos")).toContain("bg-info-bg");
    expect(de("enviar-poliza")).toContain("bg-info-bg");
  });
});

describe("LeadCard", () => {
  it("cerrada: cliente y badge del origen, ramo y última modificación con los días transcurridos", () => {
    const html = renderToStaticMarkup(<LeadCard lead={LEAD} hoy="2026-10-31" abierta={false} onToggle={noop} />);
    expect(html).toContain("Andrés Molina");
    expect(html).toContain("Póliza eliminada");
    expect(html).toContain("bg-neutral-bg");
    expect(html).toContain("Automotor");
    expect(html).toContain("Últ. modificación: 28/10/2026 · 3 días transcurridos");
    expect(html).toContain('aria-expanded="false"');
  });

  it("origen sin estado definido es neutral y «Cotización rechazada» es danger", () => {
    const de = (origen: string) => renderToStaticMarkup(<LeadCard lead={{ ...LEAD, origen }} hoy="2026-10-31" abierta={false} onToggle={noop} />);
    expect(de("Retiró el bien")).toContain("bg-neutral-bg");
    expect(de("Cotización rechazada")).toContain("bg-danger-bg");
  });

  it("abierta: el detalle muestra la descripción como texto y «Sin descripción.» si está vacía", () => {
    const abierta = renderToStaticMarkup(<LeadCard lead={LEAD} hoy="2026-10-31" abierta onToggle={noop} />);
    expect(abierta).toContain('<dl id="lead-l1"');
    expect(abierta).toContain("Se eliminó la póliza.");
    expect(abierta).not.toContain("<textarea");
    const vacia = renderToStaticMarkup(<LeadCard lead={{ ...LEAD, descripcion: "" }} hoy="2026-10-31" abierta onToggle={noop} />);
    expect(vacia).toContain("Sin descripción.");
  });
});
