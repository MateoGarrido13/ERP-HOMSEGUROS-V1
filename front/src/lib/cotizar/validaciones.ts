import { normalizarDocumento } from "./clientes";

// Validaciones del formulario «Nuevo cliente» (spec ERP-87/89, 4.2; RN-8).
// Los mensajes son los finales de la spec.

export const TIPOS_DOCUMENTO = ["DNI", "CUIT"] as const;
export type TipoDocumentoNuevo = (typeof TIPOS_DOCUMENTO)[number];

export function esTipoDocumento(valor: string): valor is TipoDocumentoNuevo {
  return (TIPOS_DOCUMENTO as readonly string[]).includes(valor);
}

export interface DatosFormularioCliente {
  // "" = todavía sin elegir.
  tipoDocumento: TipoDocumentoNuevo | "";
  numeroDocumento: string;
  nombre: string;
  apellido: string;
  razonSocial: string;
  email: string;
  telefono: string;
  comentarios: string;
}

export type CampoCliente = keyof DatosFormularioCliente;
export type ErroresCliente = Partial<Record<CampoCliente, string>>;

export const FORMULARIO_VACIO: DatosFormularioCliente = {
  tipoDocumento: "",
  numeroDocumento: "",
  nombre: "",
  apellido: "",
  razonSocial: "",
  email: "",
  telefono: "",
  comentarios: "",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorDeDocumento(tipo: TipoDocumentoNuevo, numero: string): string | undefined {
  const digitos = normalizarDocumento(tipo, numero);
  if (tipo === "DNI") return /^\d{7,8}$/.test(digitos) ? undefined : "El DNI debe tener 7 u 8 números";
  return /^\d{11}$/.test(digitos) ? undefined : "El CUIT debe tener 11 números";
}

// Devuelve un mensaje por campo inválido; vacío si todo está bien. Con el tipo
// sin elegir solo se marca el tipo: nombre y razón social dependen de él.
export function validarFormularioCliente(datos: DatosFormularioCliente): ErroresCliente {
  const errores: ErroresCliente = {};
  const { tipoDocumento } = datos;

  if (!tipoDocumento) {
    errores.tipoDocumento = "Elegí el tipo de documento";
  } else {
    const errorDocumento = errorDeDocumento(tipoDocumento, datos.numeroDocumento);
    if (errorDocumento) errores.numeroDocumento = errorDocumento;

    if (tipoDocumento === "CUIT") {
      const razon = datos.razonSocial.trim();
      if (!razon) errores.razonSocial = "Campo obligatorio";
      else if (razon.length < 2) errores.razonSocial = "Mínimo 2 caracteres";
    } else {
      if (!datos.nombre.trim()) errores.nombre = "Campo obligatorio";
      if (!datos.apellido.trim()) errores.apellido = "Campo obligatorio";
    }
  }

  if (!EMAIL.test(datos.email.trim())) errores.email = "Ingresá un email válido";
  if (datos.telefono.replace(/\D/g, "").length < 8) errores.telefono = "Mínimo 8 números";

  return errores;
}

// Cambiar DNI ↔ CUIT conserva lo escrito en los campos comunes; el nombre y
// apellido o la razón social del otro tipo se descartan (spec 6).
export function cambiarTipoDocumento(datos: DatosFormularioCliente, tipo: TipoDocumentoNuevo | ""): DatosFormularioCliente {
  if (tipo === datos.tipoDocumento) return datos;
  return { ...datos, tipoDocumento: tipo, nombre: "", apellido: "", razonSocial: "" };
}

// Nombre con el que queda el cliente en la cotización.
export function nombreDelCliente(datos: DatosFormularioCliente): string {
  if (datos.tipoDocumento === "CUIT") return datos.razonSocial.trim();
  return `${datos.nombre.trim()} ${datos.apellido.trim()}`;
}
