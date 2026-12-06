import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/asegurado",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import type { ClienteCotizacion } from "../../lib/cotizar/estado";
import { ClientePreseleccionado } from "./cliente-preseleccionado";
import { CotizacionProvider } from "./cotizacion-provider";
import { DatosAsegurado } from "./datos-asegurado";

const COMPLETO: ClienteCotizacion = {
  id: "c-1",
  nombre: "Andrés Molina",
  tipoDocumento: "DNI",
  numeroDocumento: "30123456",
  email: "andres.molina@ejemplo.com",
  telefono: "+54 9 341 555 0101",
};

const dentro = (ui: React.ReactNode, cliente: ClienteCotizacion | null = null) =>
  renderToStaticMarkup(<CotizacionProvider inicial={{ ramo: "automotor", cliente, vehiculo: null }}>{ui}</CotizacionProvider>);

describe("ClientePreseleccionado (CA-22)", () => {
  it("muestra nombre y apellido, documento, email y teléfono con los botones del contrato", () => {
    const h = dentro(<ClientePreseleccionado cliente={COMPLETO} />);
    expect(h).toContain("Datos del asegurado");
    for (const texto of ["Nombre y apellido", "Andrés Molina", "Documento", "DNI 30123456", "Email", "andres.molina@ejemplo.com", "Teléfono", "+54 9 341 555 0101"]) {
      expect(h).toContain(texto);
    }
    expect(h).toMatch(/<button[^>]*>Confirmar cliente<\/button>/);
    expect(h).toMatch(/<button[^>]*>Elegir otro cliente<\/button>/);
    expect(h).not.toContain("No cargado");
  });

  it("si faltan email o teléfono muestra «No cargado» (CA-14)", () => {
    const h = dentro(<ClientePreseleccionado cliente={{ ...COMPLETO, email: undefined, telefono: undefined }} />);
    expect(h.match(/No cargado/g)).toHaveLength(2);
  });

  it("«Datos del asegurado» con cliente ya elegido no hace la pregunta inicial (CA-22)", () => {
    const h = dentro(<DatosAsegurado />, COMPLETO);
    expect(h).toContain("Andrés Molina");
    expect(h).not.toContain("¿A quién querés asegurar?");
  });
});
