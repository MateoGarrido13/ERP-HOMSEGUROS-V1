import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/vehiculo",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import type { VehiculoDecodificado } from "../../lib/cotizar/decodificador";
import type { ClienteCotizacion } from "../../lib/cotizar/estado";
import { CargarVehiculo, ERROR_PATENTE, VistaCargarVehiculo, type EtapaVehiculo } from "./cargar-vehiculo";
import { CotizacionProvider } from "./cotizacion-provider";

const CLIENTE: ClienteCotizacion = { id: "c1", nombre: "Andrés Molina", tipoDocumento: "DNI", numeroDocumento: "30123456" };
const nada = () => {};

const vista = (cambios: Partial<Parameters<typeof VistaCargarVehiculo>[0]> = {}) =>
  renderToStaticMarkup(
    <VistaCargarVehiculo
      ramo="Automotor"
      etapa={{ tipo: "patente" }}
      patente=""
      decodificando={false}
      onCambiarPatente={nada}
      onContinuar={nada}
      onVolver={nada}
      {...cambios}
    />,
  );

describe("VistaCargarVehiculo, etapa de patente (CA-2)", () => {
  it("título, ramo, campo con su ayuda y los dos botones", () => {
    const h = vista();
    for (const t of ["Cargá el vehículo", "Ramo", "Automotor", "Patente", "Continuar", "Volver"]) expect(h).toContain(t);
    expect(h).toContain('placeholder="AAA111 o AA111AA"');
  });

  it("deja un solo «Volver», el de abajo (decisión de diseño)", () => {
    expect(vista().match(/Volver/g)).toHaveLength(1);
  });

  it("patente inválida: marca el campo, muestra el mensaje y conserva lo escrito", () => {
    const h = vista({ patente: "AB12C", error: ERROR_PATENTE });
    expect(h).toContain("La patente no tiene un formato válido");
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('value="AB12C"');
  });

  it("sin error no marca el campo", () => {
    expect(vista({ patente: "AAA111" })).not.toContain("aria-invalid");
  });

  it("decodificando: «Continuar» y el campo quedan deshabilitados, «Volver» no", () => {
    const h = vista({ patente: "AB123CD", decodificando: true });
    expect(h).toMatch(/<button[^>]*disabled=""[^>]*>Continuar<\/button>/);
    expect(h).toMatch(/<input[^>]*disabled=""/);
    expect(h).not.toMatch(/<button[^>]*disabled=""[^>]*>Volver<\/button>/);
  });

  it("sin decodificar, «Continuar» está habilitado", () => {
    expect(vista()).not.toMatch(/<button[^>]*disabled=""[^>]*>Continuar<\/button>/);
  });
});

describe("VistaCargarVehiculo, paso a la etapa 2 (CA-3, CA-4)", () => {
  const etapa = (decodificado: VehiculoDecodificado | null): EtapaVehiculo => ({
    tipo: "formulario",
    patente: "AA111AA",
    decodificado,
  });

  it("con datos decodificados los muestra", () => {
    const h = vista({ etapa: etapa({ marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: 2021 }) });
    expect(h).toContain("AA111AA");
    expect(h).toContain("Chevrolet Onix 1.2 LT 2021");
  });

  it("sin decodificar no muestra error de falla, solo avisa que no pudo", () => {
    const h = vista({ etapa: etapa(null) });
    expect(h).toContain("No pudimos decodificar el vehículo.");
    expect(h).not.toContain('role="alert"');
  });
});

describe("CargarVehiculo (CA-1)", () => {
  it("con cliente asociado muestra la etapa de patente", () => {
    const h = renderToStaticMarkup(
      <CotizacionProvider inicial={{ ramo: "automotor", cliente: CLIENTE, vehiculo: null }}>
        <CargarVehiculo />
      </CotizacionProvider>,
    );
    expect(h).toContain("Cargá el vehículo");
    expect(h).toContain("Automotor");
  });

  it("sin cliente no muestra el formulario (la redirección a «Datos del asegurado» la hace el efecto)", () => {
    const h = renderToStaticMarkup(
      <CotizacionProvider inicial={{ ramo: "automotor", cliente: null, vehiculo: null }}>
        <CargarVehiculo />
      </CotizacionProvider>,
    );
    expect(h).toBe("");
  });
});
