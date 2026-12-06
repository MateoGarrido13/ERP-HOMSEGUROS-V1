import { describe, expect, it } from "vitest";

import { esPatenteValida, normalizarPatente, validarVehiculo, type DatosFormularioVehiculo } from "./vehiculo";

const ANIO_ACTUAL = 2026;

const VALIDOS: DatosFormularioVehiculo = {
  patente: "AA111AA",
  marca: "Toyota",
  modelo: "Corolla",
  anio: "2020",
  codigoPostal: "1425",
  sumaAsegurada: "1500000",
};

function validar(cambios: Partial<DatosFormularioVehiculo>) {
  return validarVehiculo({ ...VALIDOS, ...cambios }, ANIO_ACTUAL);
}

describe("patente (CA-2)", () => {
  it("normaliza con recorte y mayúsculas", () => {
    expect(normalizarPatente("  aa111aa ")).toBe("AA111AA");
  });

  it.each(["AAA111", "AA111AA", "aa111aa", "  AA111AA  "])("acepta %j", (patente) => {
    expect(esPatenteValida(patente)).toBe(true);
    expect(validar({ patente }).patente).toBeUndefined();
  });

  it.each(["AA 111 AA", "AAA-111", "AB12C", "", "AAAA111", "111AAA"])("rechaza %j", (patente) => {
    expect(esPatenteValida(patente)).toBe(false);
    expect(validar({ patente }).patente).toBe("La patente no tiene un formato válido");
  });
});

describe("año (CA-5)", () => {
  it.each(["1980", "2026", "2027"])("acepta %s con año actual 2026", (anio) => {
    expect(validar({ anio }).anio).toBeUndefined();
  });

  it.each(["1979", "2028", "202", "20200", "", "abcd", "20.2"])("rechaza %j", (anio) => {
    expect(validar({ anio }).anio).toBe("Ingresá un año de 4 números entre 1980 y 2027");
  });

  it("el tope sigue al año actual que recibe", () => {
    expect(validarVehiculo({ ...VALIDOS, anio: "2028" }, 2027).anio).toBeUndefined();
  });
});

describe("código postal (CA-6)", () => {
  it("acepta 4 números", () => {
    expect(validar({ codigoPostal: "1425" }).codigoPostal).toBeUndefined();
  });

  it.each(["123", "12345", "", "14a5"])("rechaza %j", (codigoPostal) => {
    expect(validar({ codigoPostal }).codigoPostal).toBe("El código postal debe tener 4 números");
  });
});

describe("suma asegurada (CA-7, SUP-8)", () => {
  it.each(["100000", "1500000"])("acepta %s", (sumaAsegurada) => {
    expect(validar({ sumaAsegurada }).sumaAsegurada).toBeUndefined();
  });

  it.each(["99999", "1.500.000", "", "-200000", "150000,5", "mucho"])("rechaza %j", (sumaAsegurada) => {
    expect(validar({ sumaAsegurada }).sumaAsegurada).toBe("La suma asegurada mínima es $100.000");
  });
});

describe("marca y modelo", () => {
  it("son obligatorias y un texto en blanco cuenta como vacío", () => {
    const errores = validar({ marca: "  ", modelo: "" });
    expect(errores.marca).toBe("Campo obligatorio");
    expect(errores.modelo).toBe("Campo obligatorio");
  });
});

describe("validarVehiculo (CA-8)", () => {
  it("con todo válido no devuelve errores", () => {
    expect(validar({})).toEqual({});
  });

  it("con todos los campos inválidos devuelve un mensaje por campo", () => {
    const errores = validarVehiculo(
      { patente: "AB12C", marca: "", modelo: "", anio: "1979", codigoPostal: "123", sumaAsegurada: "99999" },
      ANIO_ACTUAL,
    );
    expect(Object.keys(errores).sort()).toEqual(["anio", "codigoPostal", "marca", "modelo", "patente", "sumaAsegurada"]);
  });
});
