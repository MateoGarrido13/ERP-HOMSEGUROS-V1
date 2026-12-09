import type { HubCotizaciones, OpcionesHub, PlanCotizado, ResultadoHub, SolicitudHub } from "./hub";

// Más que los 25 s con que el hub corta a Mercantil (TIEMPO_ESPERA_MERCANTIL_MS): así el
// degradado del hub llega antes que el corte del front. Mercantil tarda 11 a 15 s (ERP-327).
export const TIEMPO_ESPERA_HUB_MS = 30_000;

export interface OpcionesHubHttp {
  // URL completa del endpoint, por ejemplo `${SUPABASE_URL}/functions/v1/cotizar`.
  url: string;
  tiempoEsperaMs?: number;
  // Solo lo cambian las pruebas.
  fetchImpl?: typeof fetch;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

// La respuesta viene de otro servicio: se valida la forma antes de dejarla pasar.
function esPlan(valor: unknown): valor is PlanCotizado {
  if (!esRegistro(valor)) return false;
  return (
    typeof valor.proveedorId === "string" &&
    typeof valor.prima === "number" &&
    Number.isFinite(valor.prima) &&
    (valor.moneda === "ARS" || valor.moneda === "USD") &&
    typeof valor.cobertura === "string" &&
    typeof valor.vigenciaDesde === "string" &&
    typeof valor.vigenciaHasta === "string" &&
    typeof valor.estimado === "boolean" &&
    (valor.error === undefined || typeof valor.error === "string") &&
    (valor.urlDetalle === undefined || typeof valor.urlDetalle === "string")
  );
}

function esListaDePlanes(valor: unknown): valor is PlanCotizado[] {
  return Array.isArray(valor) && valor.every(esPlan);
}

// `AbortSignal.timeout` aborta con un `TimeoutError`; un corte manual, con `AbortError`.
function fueTimeout(error: unknown): boolean {
  return error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
}

export class HubCotizacionesHttp implements HubCotizaciones {
  private readonly url: string;
  private readonly tiempoEsperaMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor({ url, tiempoEsperaMs = TIEMPO_ESPERA_HUB_MS, fetchImpl = fetch }: OpcionesHubHttp) {
    this.url = url;
    this.tiempoEsperaMs = tiempoEsperaMs;
    this.fetchImpl = fetchImpl;
  }

  async cotizar(solicitud: SolicitudHub, { token }: OpcionesHub = {}): Promise<ResultadoHub> {
    const cabeceras: Record<string, string> = { "content-type": "application/json" };
    if (token) cabeceras.authorization = `Bearer ${token}`;

    // La señal cubre también la lectura del cuerpo: un hub que contesta las cabeceras y se
    // cuelga después no deja la consulta abierta.
    try {
      const res = await this.fetchImpl(this.url, {
        method: "POST",
        headers: cabeceras,
        body: JSON.stringify(solicitud),
        signal: AbortSignal.timeout(this.tiempoEsperaMs),
      });
      if (!res.ok) return { tipo: "error_hub", status: res.status };

      const cuerpo: unknown = await res.json().catch((error: unknown) => {
        if (fueTimeout(error)) throw error;
        return undefined;
      });
      return esListaDePlanes(cuerpo) ? { tipo: "ok", planes: cuerpo } : { tipo: "error_hub", status: res.status };
    } catch (error) {
      return fueTimeout(error) ? { tipo: "timeout" } : { tipo: "sin_conexion" };
    }
  }
}
