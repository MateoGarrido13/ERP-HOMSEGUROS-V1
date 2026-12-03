import { normalizarDocumento, type ClienteResumen, type ClientesRepo } from "./clientes";
import type { ClienteCotizacion } from "./estado";
import { nombreDelCliente, validarFormularioCliente, type DatosFormularioCliente, type ErroresCliente } from "./validaciones";

export type ResultadoEnvio =
  | { tipo: "invalido"; errores: ErroresCliente }
  // El documento ya es de un cliente de este PAS (CA-15, RN-7): se ofrece usarlo.
  | { tipo: "duplicado"; cliente: ClienteResumen }
  // Datos válidos y documento libre: la cotización queda con este cliente, sin escribir en base (CA-9).
  | { tipo: "listo"; cliente: ClienteCotizacion }
  // Falló la consulta: no se asume que el documento está libre (CA-18).
  | { tipo: "falla" }
  | { tipo: "sinConexion" };

const sinConexion = () => typeof navigator !== "undefined" && navigator.onLine === false;

// «Cotizar ahora» (CU-10 pasos 5 y 6): valida, consulta si el documento ya
// existe en la cartera del PAS y arma el cliente de la cotización.
export async function enviarClienteNuevo(datos: DatosFormularioCliente, repo: ClientesRepo): Promise<ResultadoEnvio> {
  const errores = validarFormularioCliente(datos);
  if (Object.keys(errores).length > 0) return { tipo: "invalido", errores };
  if (sinConexion()) return { tipo: "sinConexion" };

  const tipoDocumento = datos.tipoDocumento;
  const numeroDocumento = normalizarDocumento(tipoDocumento, datos.numeroDocumento);
  try {
    const existente = await repo.buscarPorDocumentoEnMiCartera(tipoDocumento, numeroDocumento);
    if (existente) return { tipo: "duplicado", cliente: existente };
  } catch {
    return sinConexion() ? { tipo: "sinConexion" } : { tipo: "falla" };
  }

  return {
    tipo: "listo",
    cliente: {
      nombre: nombreDelCliente(datos),
      tipoDocumento,
      numeroDocumento,
      email: datos.email.trim(),
      telefono: datos.telefono.trim(),
    },
  };
}
