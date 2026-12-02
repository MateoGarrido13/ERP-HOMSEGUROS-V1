import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/asegurado/existente",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import type { ClienteResumen } from "../../lib/cotizar/clientes";
import { VistaListaClientes, type CargaClientes } from "./lista-clientes";

const c = (over: Partial<ClienteResumen> & { id: string; nombre: string }): ClienteResumen => ({ cantidadPolizas: 1, ...over });

const vista = (carga: CargaClientes) =>
  renderToStaticMarkup(<VistaListaClientes carga={carga} onElegir={() => {}} onReintentar={() => {}} />);

describe("VistaListaClientes", () => {
  it("lista cada cliente con su nombre y ramo · localidad, o solo el ramo, o N pólizas (CA-11)", () => {
    const h = vista({
      tipo: "listo",
      clientes: [
        c({ id: "1", nombre: "Andrés Molina", ramo: "AU", localidad: "Rosario" }),
        c({ id: "2", nombre: "Sofía Ruiz", ramo: "HO" }),
        c({ id: "3", nombre: "Lucía Fernández", cantidadPolizas: 2, ramo: "AU", localidad: "Rosario" }),
      ],
    });
    expect(h).toContain("Elegí el cliente");
    expect(h).toMatch(/Andrés Molina<\/span><span[^>]*>Automotor · Rosario</);
    expect(h).toMatch(/Sofía Ruiz<\/span><span[^>]*>Hogar</);
    expect(h).toMatch(/Lucía Fernández<\/span><span[^>]*>2 pólizas</);
    expect(h).not.toContain("No tenés clientes");
  });

  it("ofrece «Cambiar a cliente nuevo» hacia el formulario y «‹ Datos del asegurado» (CA-13)", () => {
    const h = vista({ tipo: "listo", clientes: [c({ id: "1", nombre: "Ana" })] });
    expect(h).toMatch(/<a [^>]*href="\/cotizar\/asegurado\/nuevo"[^>]*>Cambiar a cliente nuevo/);
    expect(h).toMatch(/<a [^>]*href="\/cotizar\/asegurado"[^>]*>‹ Datos del asegurado/);
  });

  it("sin clientes muestra el estado vacío con «Nuevo cliente» hacia el formulario y sin lista (CA-12)", () => {
    const h = vista({ tipo: "listo", clientes: [] });
    expect(h).toContain("No tenés clientes para elegir.");
    expect(h).toMatch(/<a [^>]*href="\/cotizar\/asegurado\/nuevo"[^>]*>Nuevo cliente/);
    expect(h).not.toContain("<ul");
    expect(h).not.toContain("Cambiar a cliente nuevo");
  });

  it("mientras carga muestra «Cargando clientes…» y nada más", () => {
    const h = vista({ tipo: "cargando" });
    expect(h).toContain("Cargando clientes…");
    expect(h).not.toContain("<ul");
    expect(h).not.toContain("Nuevo cliente");
  });

  it("si falla la carga informa sin detalle técnico y ofrece «Reintentar»", () => {
    const h = vista({ tipo: "error" });
    expect(h).toContain("No pudimos cargar tus clientes. Probá de nuevo.");
    expect(h).toMatch(/<button[^>]*>Reintentar<\/button>/);
    expect(h).not.toContain("<ul");
  });
});
