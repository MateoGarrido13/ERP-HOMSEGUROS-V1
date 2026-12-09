import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/vehiculo",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import { VistaFormularioVehiculo, valoresIniciales } from "./formulario-vehiculo";

const nada = () => {};
const ONIX = { marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: 2021 };

const vista = (cambios: Partial<Parameters<typeof VistaFormularioVehiculo>[0]> = {}) =>
  renderToStaticMarkup(
    <VistaFormularioVehiculo
      ramo="Automotor"
      patente="AB123CD"
      valores={valoresIniciales(null)}
      errores={{}}
      enviando={false}
      onCambiar={nada}
      onCalcular={nada}
      onEditarPatente={nada}
      onVolver={nada}
      {...cambios}
    />,
  );

describe("valoresIniciales (CA-3, CA-4, CA-13)", () => {
  it("precarga marca, modelo y año decodificados", () => {
    expect(valoresIniciales(ONIX)).toMatchObject({ marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: "2021" });
  });

  it("sin decodificar deja los tres vacíos", () => {
    expect(valoresIniciales(null)).toMatchObject({ marca: "", modelo: "", anio: "" });
  });

  it("uso particular y GNC y 0 km apagados por defecto", () => {
    expect(valoresIniciales(null)).toMatchObject({ uso: "particular", gnc: false, ceroKm: false });
  });
});

describe("VistaFormularioVehiculo (CA-5 a CA-9)", () => {
  it("muestra título, ramo, patente, todos los campos y los botones", () => {
    const h = vista();
    for (const t of ["Cargá el vehículo", "Automotor", "AB123CD", "Marca", "Modelo/línea", "Año", "Código postal", "Uso", "Suma asegurada", "GNC", "0 km", "Calcular cotización", "Volver"])
      expect(h).toContain(t);
    expect(h).toContain('placeholder="Ej: Fiat"');
    expect(h).toContain('placeholder="Mínimo $100.000"');
  });

  it("muestra la patente con el enlace «Cambiar patente» (CA-12)", () => {
    const h = vista();
    expect(h).toContain("AB123CD");
    expect(h).toMatch(/<button[^>]*type="button"[^>]*>Cambiar patente<\/button>/);
  });

  it("enviando: «Cambiar patente» queda deshabilitado", () => {
    expect(vista({ enviando: true })).toMatch(/<button[^>]*disabled=""[^>]*>Cambiar patente<\/button>/);
  });

  it("deja un solo «Volver»", () => {
    expect(vista().match(/Volver/g)).toHaveLength(1);
  });

  it("uso ofrece Particular y Comercial, con Particular elegido", () => {
    const h = vista();
    expect(h).toContain("Comercial");
    expect(h).toMatch(/<option value="particular" selected=""/);
  });

  it("muestra «Localidad» después de «Código postal», vacío, con su placeholder y un tope de 100 caracteres", () => {
    const h = vista();
    expect(h.indexOf("Localidad")).toBeGreaterThan(h.indexOf("Código postal"));
    expect(h.indexOf("Localidad")).toBeLessThan(h.indexOf("Uso"));
    const input = h.match(/<input[^>]*name="localidad"[^>]*>/)?.[0] ?? "";
    expect(input).toContain('placeholder="Ej: Tandil"');
    expect(input).toContain('maxLength="100"');
    expect(input).not.toMatch(/value="[^"]/);
  });

  it("sin decodificar no marca ningún campo", () => {
    expect(vista()).not.toContain("aria-invalid");
  });

  it("precarga lo decodificado en los campos", () => {
    const h = vista({ valores: valoresIniciales(ONIX) });
    expect(h).toContain('value="Chevrolet"');
    expect(h).toContain('value="Onix 1.2 LT"');
    expect(h).toContain('value="2021"');
  });

  it("marca todos los errores a la vez con su mensaje", () => {
    const h = vista({
      valores: { ...valoresIniciales(null), anio: "1975", codigoPostal: "123", localidad: "", sumaAsegurada: "50000" },
      errores: {
        marca: "Campo obligatorio",
        modelo: "Campo obligatorio",
        anio: "Ingresá un año de 4 números entre 1980 y 2027",
        codigoPostal: "El código postal debe tener 4 números",
        localidad: "Campo obligatorio",
        sumaAsegurada: "La suma asegurada mínima es $100.000",
      },
    });
    expect(h.match(/aria-invalid="true"/g)).toHaveLength(6);
    for (const m of ["Campo obligatorio", "Ingresá un año de 4 números entre 1980 y 2027", "El código postal debe tener 4 números", "La suma asegurada mínima es $100.000"])
      expect(h).toContain(m);
  });

  it("enviando: deshabilita «Calcular cotización»", () => {
    expect(vista({ enviando: true })).toMatch(/<button[^>]*disabled=""[^>]*>Calcular cotización<\/button>/);
  });
});
