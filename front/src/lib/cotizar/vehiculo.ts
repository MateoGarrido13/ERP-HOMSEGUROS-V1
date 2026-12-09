// Vehículo de la cotización y sus validaciones (spec ERP-101, 4 y 4.2).
// Módulo puro: la validación ocurre una sola vez, en el formulario, que es
// donde entra el dato. El estado de la cotización recibe un vehículo ya válido.

import type { VehiculoDecodificado } from "./decodificador";

export const USOS = ["particular", "comercial"] as const;
export type UsoVehiculo = (typeof USOS)[number];

export interface VehiculoCotizacion {
  // Normalizada: mayúsculas y sin espacios en los bordes.
  patente: string;
  marca: string;
  // "Modelo/línea" del CU-17.
  modelo: string;
  anio: number;
  codigoPostal: string;
  // La necesita Mercantil para cotizar (ERP-329). Texto libre, sin tildes forzadas.
  localidad: string;
  uso: UsoVehiculo;
  gnc: boolean;
  ceroKm: boolean;
  // En pesos.
  sumaAsegurada: number;
}

// Lo que el PAS escribe: todo texto hasta que se valida.
export interface DatosFormularioVehiculo {
  patente: string;
  marca: string;
  modelo: string;
  anio: string;
  codigoPostal: string;
  localidad: string;
  sumaAsegurada: string;
}

export type CampoVehiculo = keyof DatosFormularioVehiculo;
export type ErroresVehiculo = Partial<Record<CampoVehiculo, string>>;

export const ANIO_MINIMO = 1980;
export const SUMA_ASEGURADA_MINIMA = 100000;
// Tope que acepta `POST /cotizar` (MAX_LOCALIDAD en el hub).
export const LOCALIDAD_MAXIMA = 100;

const PATENTE_VIEJA = /^[A-Z]{3}\d{3}$/;
const PATENTE_MERCOSUR = /^[A-Z]{2}\d{3}[A-Z]{2}$/;
const SOLO_DIGITOS = /^\d+$/;

export function normalizarPatente(patente: string): string {
  return patente.trim().toUpperCase();
}

export function esPatenteValida(patente: string): boolean {
  const normalizada = normalizarPatente(patente);
  return PATENTE_VIEJA.test(normalizada) || PATENTE_MERCOSUR.test(normalizada);
}

// `anioActual` entra por parámetro para que el test no dependa del reloj.
export function validarVehiculo(datos: DatosFormularioVehiculo, anioActual: number): ErroresVehiculo {
  const errores: ErroresVehiculo = {};

  if (!esPatenteValida(datos.patente)) errores.patente = "La patente no tiene un formato válido";
  if (datos.marca.trim() === "") errores.marca = "Campo obligatorio";
  if (datos.modelo.trim() === "") errores.modelo = "Campo obligatorio";

  const anioMaximo = anioActual + 1;
  const anio = datos.anio.trim();
  if (!/^\d{4}$/.test(anio) || Number(anio) < ANIO_MINIMO || Number(anio) > anioMaximo) {
    errores.anio = `Ingresá un año de 4 números entre ${ANIO_MINIMO} y ${anioMaximo}`;
  }

  if (!/^\d{4}$/.test(datos.codigoPostal.trim())) {
    errores.codigoPostal = "El código postal debe tener 4 números";
  }

  if (datos.localidad.trim() === "") errores.localidad = "Campo obligatorio";

  // Entero en pesos, solo dígitos (SUP-8): "1.500.000" no vale.
  const suma = datos.sumaAsegurada.trim();
  if (!SOLO_DIGITOS.test(suma) || Number(suma) < SUMA_ASEGURADA_MINIMA) {
    errores.sumaAsegurada = "La suma asegurada mínima es $100.000";
  }

  return errores;
}

// Lo que el formulario del vehículo guarda además de la patente.
export interface ValoresFormularioVehiculo extends Omit<DatosFormularioVehiculo, "patente"> {
  uso: UsoVehiculo;
  gnc: boolean;
  ceroKm: boolean;
}

export type ResultadoFormularioVehiculo =
  | { tipo: "invalido"; errores: ErroresVehiculo }
  | { tipo: "valido"; vehiculo: VehiculoCotizacion };

// Lo que pasa al tocar «Calcular cotización» (CU-17 paso 6): valida todos los
// campos a la vez y, con todo válido, arma el vehículo que se guarda en la
// cotización. No consulta a ninguna compañía (RN-7).
export function resolverFormularioVehiculo(
  patente: string,
  valores: ValoresFormularioVehiculo,
  anioActual: number,
): ResultadoFormularioVehiculo {
  const errores = validarVehiculo({ ...valores, patente }, anioActual);
  if (Object.keys(errores).length > 0) return { tipo: "invalido", errores };
  return {
    tipo: "valido",
    vehiculo: {
      patente: normalizarPatente(patente),
      marca: valores.marca.trim(),
      modelo: valores.modelo.trim(),
      anio: Number(valores.anio.trim()),
      codigoPostal: valores.codigoPostal.trim(),
      localidad: valores.localidad.trim(),
      uso: valores.uso,
      gnc: valores.gnc,
      ceroKm: valores.ceroKm,
      sumaAsegurada: Number(valores.sumaAsegurada.trim()),
    },
  };
}

// Qué pasa con el formulario al confirmar una patente (CU-17 SUP_2). La patente
// identifica al vehículo real, así que si cambió y la nueva decodifica, marca,
// modelo/línea y año se pisan siempre con lo decodificado: no se mezclan datos de
// dos autos. Si no decodifica, o si el PAS confirmó la misma patente, no se toca
// nada (lo ya corregido se conserva). Código postal, localidad, uso, GNC, 0 km
// y suma asegurada no se tocan nunca.
export function fusionarDecodificado(
  valores: ValoresFormularioVehiculo,
  decodificado: VehiculoDecodificado | null,
  patenteCambio: boolean,
): ValoresFormularioVehiculo {
  if (!decodificado || !patenteCambio) return valores;
  return {
    ...valores,
    marca: decodificado.marca,
    modelo: decodificado.modelo,
    anio: String(decodificado.anio),
  };
}

// Cómo se nombran los usos en pantalla (formulario y resumen).
export const NOMBRE_USO: Record<UsoVehiculo, string> = { particular: "Particular", comercial: "Comercial" };

// «$ 18.400.000»: puntos de miles, como en el resumen de Figma. Sin Intl para no
// depender de los datos de idioma de cada entorno.
export function formatearSumaAsegurada(suma: number): string {
  return `$ ${String(suma).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
