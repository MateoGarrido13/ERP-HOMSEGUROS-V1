import { esPatenteValida, normalizarPatente } from "./vehiculo";

// Decodificación de la patente (spec ERP-101, 4 y SUP-1). Hoy la implementa un
// vehículo fijo (`decodificador.ejemplo.ts`); el servicio real se enchufa
// cambiando solo `index.ts`.

export interface VehiculoDecodificado {
  marca: string;
  modelo: string;
  anio: number;
}

export interface DecodificadorPatente {
  // `null` significa que no se pudo decodificar.
  decodificar(patente: string): Promise<VehiculoDecodificado | null>;
}

function estaCompleto(resultado: VehiculoDecodificado | null | undefined): resultado is VehiculoDecodificado {
  return (
    resultado != null &&
    typeof resultado.marca === "string" &&
    resultado.marca.trim() !== "" &&
    typeof resultado.modelo === "string" &&
    resultado.modelo.trim() !== "" &&
    Number.isInteger(resultado.anio)
  );
}

// Punto único que usan las pantallas: normaliza la patente y devuelve `null`
// si el decodificador falla o trae un resultado incompleto. Una falla no se
// muestra al PAS: completa marca, modelo y año a mano (CU-17 3a, CA-4).
export async function decodificarPatente(
  decodificador: DecodificadorPatente,
  patente: string,
): Promise<VehiculoDecodificado | null> {
  try {
    const resultado = await decodificador.decodificar(normalizarPatente(patente));
    return estaCompleto(resultado) ? resultado : null;
  } catch {
    return null;
  }
}

export type ResultadoPatente =
  | { tipo: "invalida" }
  | { tipo: "decodificada"; patente: string; decodificado: VehiculoDecodificado | null };

// Lo que pasa al tocar «Continuar» en la etapa de patente (CU-17 pasos 2 y 3):
// un formato inválido no llama al decodificador (RN-2); uno válido decodifica
// y pasa a la etapa 2, con los datos o con `decodificado: null` si no pudo.
export async function procesarPatente(
  decodificador: DecodificadorPatente,
  patente: string,
): Promise<ResultadoPatente> {
  if (!esPatenteValida(patente)) return { tipo: "invalida" };
  const normalizada = normalizarPatente(patente);
  return { tipo: "decodificada", patente: normalizada, decodificado: await decodificarPatente(decodificador, normalizada) };
}
