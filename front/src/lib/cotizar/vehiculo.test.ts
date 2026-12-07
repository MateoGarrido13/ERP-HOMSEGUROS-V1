import { describe, expect, it } from "vitest";

import {
  esPatenteValida,
  fusionarDecodificado,
  normalizarPatente,
  resolverFormularioVehiculo,
  validarVehiculo,
  type DatosFormularioVehiculo,
  type ValoresFormularioVehiculo,
} from "./vehiculo";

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

describe("resolverFormularioVehiculo (CA-8, CA-9, CA-13)", () => {
  const VALORES: ValoresFormularioVehiculo = {
    marca: "  Chevrolet ",
    modelo: "Onix 1.2 LT",
    anio: " 2021",
    codigoPostal: "1425",
    sumaAsegurada: "1500000",
    uso: "particular",
    gnc: false,
    ceroKm: false,
  };

  it("con todo válido arma el vehículo con la patente normalizada y los números ya convertidos", () => {
    expect(resolverFormularioVehiculo("aa111aa", VALORES, ANIO_ACTUAL)).toEqual({
      tipo: "valido",
      vehiculo: {
        patente: "AA111AA",
        marca: "Chevrolet",
        modelo: "Onix 1.2 LT",
        anio: 2021,
        codigoPostal: "1425",
        uso: "particular",
        gnc: false,
        ceroKm: false,
        sumaAsegurada: 1500000,
      },
    });
  });

  it("conserva uso comercial, GNC y 0 km", () => {
    const r = resolverFormularioVehiculo("AAA111", { ...VALORES, uso: "comercial", gnc: true, ceroKm: true }, ANIO_ACTUAL);
    expect(r.tipo === "valido" && r.vehiculo).toMatchObject({ uso: "comercial", gnc: true, ceroKm: true });
  });

  it("con varios campos inválidos devuelve todos los errores a la vez y no arma el vehículo", () => {
    const r = resolverFormularioVehiculo(
      "AAA111",
      { ...VALORES, marca: "", modelo: "", anio: "1975", codigoPostal: "123", sumaAsegurada: "50000" },
      ANIO_ACTUAL,
    );
    expect(r.tipo).toBe("invalido");
    expect(r.tipo === "invalido" && Object.keys(r.errores).sort()).toEqual(["anio", "codigoPostal", "marca", "modelo", "sumaAsegurada"]);
  });

  it("con el decodificador sin datos, marca, modelo y año vacíos se marcan sin otro error", () => {
    const r = resolverFormularioVehiculo("AAA111", { ...VALORES, marca: "", modelo: "", anio: "" }, ANIO_ACTUAL);
    expect(r.tipo === "invalido" && Object.keys(r.errores).sort()).toEqual(["anio", "marca", "modelo"]);
  });
});

describe("fusionarDecodificado (CA-12, SUP-2)", () => {
  const ANTERIOR = { marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: 2021 };
  const NUEVO = { marca: "Fiat", modelo: "Cronos 1.3", anio: 2023 };
  const BASE: ValoresFormularioVehiculo = {
    marca: "Chevrolet",
    modelo: "Onix 1.2 LT",
    anio: "2021",
    codigoPostal: "1425",
    sumaAsegurada: "1500000",
    uso: "comercial",
    gnc: true,
    ceroKm: true,
  };

  it("reemplaza marca, modelo y año que siguen iguales al valor decodificado anterior", () => {
    expect(fusionarDecodificado(BASE, ANTERIOR, NUEVO)).toMatchObject({ marca: "Fiat", modelo: "Cronos 1.3", anio: "2023" });
  });

  it("conserva la marca que el PAS corrigió a mano", () => {
    const r = fusionarDecodificado({ ...BASE, marca: "Chevrolet Argentina" }, ANTERIOR, NUEVO);
    expect(r).toMatchObject({ marca: "Chevrolet Argentina", modelo: "Cronos 1.3", anio: "2023" });
  });

  it("conserva modelo y año corregidos", () => {
    const r = fusionarDecodificado({ ...BASE, modelo: "Onix Plus", anio: "2022" }, ANTERIOR, NUEVO);
    expect(r).toMatchObject({ marca: "Fiat", modelo: "Onix Plus", anio: "2022" });
  });

  it("completa un campo vacío aunque lo demás esté corregido", () => {
    const r = fusionarDecodificado({ ...BASE, marca: "Ford", modelo: "", anio: "" }, ANTERIOR, NUEVO);
    expect(r).toMatchObject({ marca: "Ford", modelo: "Cronos 1.3", anio: "2023" });
  });

  it("sin decodificado anterior completa solo los vacíos", () => {
    const vacios = { ...BASE, marca: "", modelo: "", anio: "" };
    expect(fusionarDecodificado(vacios, null, NUEVO)).toMatchObject({ marca: "Fiat", modelo: "Cronos 1.3", anio: "2023" });
    expect(fusionarDecodificado({ ...vacios, marca: "Ford" }, null, NUEVO).marca).toBe("Ford");
  });

  it("si la nueva patente no decodifica no toca nada", () => {
    expect(fusionarDecodificado(BASE, ANTERIOR, null)).toEqual(BASE);
  });

  it("compara sin espacios sobrantes", () => {
    expect(fusionarDecodificado({ ...BASE, marca: " Chevrolet " }, ANTERIOR, NUEVO).marca).toBe("Fiat");
  });

  it("conserva siempre código postal, uso, GNC, 0 km y suma", () => {
    const r = fusionarDecodificado(BASE, ANTERIOR, NUEVO);
    expect(r).toMatchObject({ codigoPostal: "1425", sumaAsegurada: "1500000", uso: "comercial", gnc: true, ceroKm: true });
  });

  it("no modifica el objeto recibido", () => {
    const copia = { ...BASE };
    fusionarDecodificado(BASE, ANTERIOR, NUEVO);
    expect(BASE).toEqual(copia);
  });
});
