import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/proximo-paso",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import type { VehiculoCotizacion } from "../../lib/cotizar/vehiculo";
import { CotizacionProvider } from "./cotizacion-provider";
import { ProximoPaso } from "./proximo-paso";

const CLIENTE = { id: "c1", nombre: "Andrés Molina", tipoDocumento: "DNI", numeroDocumento: "30123456" };
const VEHICULO: VehiculoCotizacion = {
  patente: "AB123CD",
  marca: "Chevrolet",
  modelo: "Onix 1.2 LT",
  anio: 2021,
  codigoPostal: "7000",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 18400000,
};

const html = (cliente: typeof CLIENTE | null, vehiculo: VehiculoCotizacion | null = VEHICULO) =>
  renderToStaticMarkup(
    <CotizacionProvider inicial={{ ramo: "automotor", cliente, vehiculo }}>
      <ProximoPaso />
    </CotizacionProvider>,
  );

describe("ProximoPaso con cliente y vehículo (CA-9)", () => {
  it("muestra el título, el cliente, la leyenda y «Volver»", () => {
    const h = html(CLIENTE);
    expect(h).toContain("Cliente elegido");
    expect(h).toContain("Andrés Molina");
    expect(h).toContain(
      "Los datos del vehículo quedaron cargados. La comparación de cotizaciones viene en el próximo paso, que todavía no está disponible.",
    );
    expect(h).toMatch(/<button[^>]*>Volver<\/button>/);
  });

  it("muestra los ocho datos del vehículo con el formato de Figma", () => {
    const h = html(CLIENTE);
    for (const etiqueta of ["Patente", "Vehículo", "Código postal", "Localidad", "Uso", "GNC", "0 km", "Suma asegurada"]) expect(h).toContain(etiqueta);
    for (const valor of ["AB123CD", "Chevrolet Onix 1.2 LT · 2021", "7000", "Tandil", "Particular", "$ 18.400.000"]) expect(h).toContain(valor);
  });

  it("GNC y 0 km apagados dicen «No» y encendidos dicen «Sí»", () => {
    const apagados = html(CLIENTE);
    expect(apagados.match(/>No</g)).toHaveLength(2);
    const encendidos = html(CLIENTE, { ...VEHICULO, gnc: true, ceroKm: true, uso: "comercial" });
    expect(encendidos.match(/>Sí</g)).toHaveLength(2);
    expect(encendidos).toContain("Comercial");
  });

  it("ya no dice que la carga del auto no está disponible", () => {
    expect(html(CLIENTE)).not.toContain("La carga de los datos del auto viene en el próximo paso");
  });
});

describe("ProximoPaso sin datos suficientes", () => {
  it("sin cliente no muestra nada (redirige a Datos del asegurado)", () => {
    expect(html(null)).not.toContain("Cliente elegido");
  });

  it("con cliente pero sin vehículo no muestra el resumen (redirige a cargar el vehículo)", () => {
    const h = html(CLIENTE, null);
    expect(h).not.toContain("Cliente elegido");
    expect(h).not.toContain("Suma asegurada");
  });
});
