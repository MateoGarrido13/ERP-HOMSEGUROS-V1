import { describe, expect, it } from "vitest";

import {
  cambiarTipoDocumento,
  esTipoDocumento,
  FORMULARIO_VACIO,
  nombreDelCliente,
  validarFormularioCliente,
  type DatosFormularioCliente,
} from "./validaciones";

const DNI_OK: DatosFormularioCliente = {
  ...FORMULARIO_VACIO,
  tipoDocumento: "DNI",
  numeroDocumento: "30123456",
  nombre: "Andrés",
  apellido: "Molina",
  email: "andres@correo.com",
  telefono: "3415550101",
};
const CUIT_OK: DatosFormularioCliente = {
  ...FORMULARIO_VACIO,
  tipoDocumento: "CUIT",
  numeroDocumento: "30712345678",
  razonSocial: "Del Sur SA",
  email: "info@delsur.com",
  telefono: "3415550101",
};

describe("validarFormularioCliente", () => {
  it("datos válidos de DNI y de CUIT no dan errores (comentarios opcional)", () => {
    expect(validarFormularioCliente(DNI_OK)).toEqual({});
    expect(validarFormularioCliente(CUIT_OK)).toEqual({});
  });

  it("formulario vacío: solo marca el tipo, más email y teléfono", () => {
    expect(validarFormularioCliente(FORMULARIO_VACIO)).toEqual({
      tipoDocumento: "Elegí el tipo de documento",
      email: "Ingresá un email válido",
      telefono: "Mínimo 8 números",
    });
  });

  it("DNI de 7 u 8 números; \"30.123.456\" se normaliza y es válido (CA-7)", () => {
    for (const ok of ["1234567", "30123456", "30.123.456"]) {
      expect(validarFormularioCliente({ ...DNI_OK, numeroDocumento: ok }).numeroDocumento).toBeUndefined();
    }
    for (const mal of ["", "123456", "123456789", "abc", "ab1234567xyz"]) {
      expect(validarFormularioCliente({ ...DNI_OK, numeroDocumento: mal }).numeroDocumento).toBe("El DNI debe tener 7 u 8 números");
    }
  });

  it("CUIT con letras es inválido aunque queden 11 dígitos", () => {
    expect(validarFormularioCliente({ ...CUIT_OK, numeroDocumento: "30a712345678" }).numeroDocumento).toBe("El CUIT debe tener 11 números");
  });

  it("CUIT de 11 números (CA-7)", () => {
    expect(validarFormularioCliente({ ...CUIT_OK, numeroDocumento: "30-71234567-8" }).numeroDocumento).toBeUndefined();
    expect(validarFormularioCliente({ ...CUIT_OK, numeroDocumento: "2030123" }).numeroDocumento).toBe("El CUIT debe tener 11 números");
  });

  it("razón social: vacía → obligatorio; 1 carácter → mínimo 2 (CA-7)", () => {
    expect(validarFormularioCliente({ ...CUIT_OK, razonSocial: "  " }).razonSocial).toBe("Campo obligatorio");
    expect(validarFormularioCliente({ ...CUIT_OK, razonSocial: "A" }).razonSocial).toBe("Mínimo 2 caracteres");
    expect(validarFormularioCliente({ ...CUIT_OK, razonSocial: "AB" }).razonSocial).toBeUndefined();
  });

  it("nombre y apellido obligatorios con DNI; con CUIT no se piden (CA-8)", () => {
    const e = validarFormularioCliente({ ...DNI_OK, nombre: " ", apellido: "" });
    expect(e.nombre).toBe("Campo obligatorio");
    expect(e.apellido).toBe("Campo obligatorio");
    expect(validarFormularioCliente({ ...CUIT_OK, nombre: "", apellido: "" })).toEqual({});
  });

  it("email inválido y teléfono corto (CA-8)", () => {
    for (const mal of ["", "juan@", "juan", "a b@c.com"]) {
      expect(validarFormularioCliente({ ...DNI_OK, email: mal }).email).toBe("Ingresá un email válido");
    }
    expect(validarFormularioCliente({ ...DNI_OK, telefono: "1234" }).telefono).toBe("Mínimo 8 números");
    expect(validarFormularioCliente({ ...DNI_OK, telefono: "+54 9 341 555 0101" }).telefono).toBeUndefined();
  });

  it("con el tipo sin elegir no marca número, nombre ni razón social", () => {
    const e = validarFormularioCliente({ ...DNI_OK, tipoDocumento: "", numeroDocumento: "1" });
    expect(Object.keys(e)).toEqual(["tipoDocumento"]);
  });
});

describe("cambiarTipoDocumento", () => {
  it("DNI → CUIT conserva el resto y descarta nombre y apellido", () => {
    const r = cambiarTipoDocumento(DNI_OK, "CUIT");
    expect(r).toMatchObject({ tipoDocumento: "CUIT", numeroDocumento: "30123456", email: "andres@correo.com", telefono: "3415550101", nombre: "", apellido: "", razonSocial: "" });
    // y revalida con el nuevo tipo
    expect(validarFormularioCliente(r).numeroDocumento).toBe("El CUIT debe tener 11 números");
  });
  it("mismo tipo no cambia nada", () => {
    expect(cambiarTipoDocumento(DNI_OK, "DNI")).toBe(DNI_OK);
  });
});

describe("nombreDelCliente", () => {
  it("nombre y apellido, o razón social con CUIT", () => {
    expect(nombreDelCliente({ ...DNI_OK, nombre: " Andrés ", apellido: "Molina " })).toBe("Andrés Molina");
    expect(nombreDelCliente(CUIT_OK)).toBe("Del Sur SA");
  });
});

describe("esTipoDocumento", () => {
  it("acepta solo DNI y CUIT", () => {
    expect(["DNI", "CUIT"].every(esTipoDocumento)).toBe(true);
    expect(["", "dni", "PASAPORTE"].some(esTipoDocumento)).toBe(false);
  });
});
