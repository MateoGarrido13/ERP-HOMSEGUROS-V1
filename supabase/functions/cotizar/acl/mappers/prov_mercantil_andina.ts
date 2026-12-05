// ACL Prov_Mercantil_Andina — flujo real (paso 06a)
// Documentación de supuesto: APIS/MercantilAndina/REQUEST-COTIZAR-AUTO.md
// Localidad y vehículo son pasos opcionales (GET); en v1 se resuelven con valores por defecto
// porque la solicitud canónica aún no trae código postal. Solo se usa HttpClient.post.

import {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";
import { HttpClient } from "../../../_shared/httpClient.ts";

// Cache de JWT por worker (~1 hora)
let tokenCache: { access_token: string; expiraEn: number } | null = null;

const USO_MAP: Record<string, number> = { particular: 1, comercial: 2 };

export class ProvMercantilAndinaACL implements IProveedorACL {
  readonly proveedorId = "prov_mercantil_andina";
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async cotizar(
    solicitud: SolicitudCotizacion,
    signal: AbortSignal
  ): Promise<CotizacionCanonica[]> {
    try {
      const token = await this.obtenerJWT(signal);

      const request = this.toProveedorRequest(solicitud);
      const response = await this.httpClient.post<RespuestaCotizacion>(
        "/cotizaciones/v2/auto",
        request,
        signal
      );

      const resultado = response.resultado ?? [];
      return resultado.map((plan) => this.toCanonical(plan, response));
    } catch (error) {
      return [
        {
          proveedorId: "prov_mercantil_andina",
          prima: 0,
          moneda: "ARS",
          cobertura: "",
          vigenciaDesde: "",
          vigenciaHasta: "",
          error: error instanceof Error ? error.message : String(error),
          estimado: true,
        },
      ];
    }
  }

  private async obtenerJWT(signal: AbortSignal): Promise<string> {
    const ahora = Date.now();
    if (tokenCache && ahora < tokenCache.expiraEn) {
      return tokenCache.access_token;
    }

    const credenciales = {
      client_id: Deno.env.get("MERCANTIL_CLIENT_ID") ?? "",
      username: Deno.env.get("MERCANTIL_USERNAME") ?? "",
      password: Deno.env.get("MERCANTIL_PASSWORD") ?? "",
      grant_type: "client_credentials",
      "Ocp-Apim-Subscription-Key": Deno.env.get("MERCANTIL_SUBSCRIPTION_KEY") ?? "",
    };

    const response = await this.httpClient.post<{ access_token: string; expires_in?: number }>(
      "/credenciales/v2/",
      credenciales,
      signal
    );

    const expiraEn =
      ahora + ((response.expires_in ?? 3600) * 1000) - 60_000; // margen 1 minuto
    tokenCache = { access_token: response.access_token, expiraEn };
    return response.access_token;
  }

  private toProveedorRequest(solicitud: SolicitudCotizacion): unknown {
    const uso = solicitud.vehiculo ? "particular" : "comercial";
    return {
      localidad: {
        codigo_postal: 0,
        id: 0,
      },
      vehiculo: {
        infoauto: 0,
        anio: solicitud.vehiculo?.anio ?? 0,
        uso: USO_MAP[uso] ?? 1,
        gnc: false,
        rastreo: 0,
      },
      comision: 0,
      bonificacion: 0,
      periodo: 12,
      cuotas: 1,
      pago: { tipo_pago: "tarjeta" },
      ajuste_suma: 0,
      iva: 0,
      desglose: true,
      productor: { id: 0 },
    };
  }

  private toCanonical(
    plan: ResultadoPlan,
    response: RespuestaCotizacion
  ): CotizacionCanonica {
    const desde = response.fecha_cotizacion ?? "";
    return {
      proveedorId: "prov_mercantil_andina",
      prima: plan.desglose?.total?.prema ?? 0,
      moneda: "ARS",
      cobertura: plan.texto ?? plan.producto ?? "",
      vigenciaDesde: desde,
      vigenciaHasta: this.calcularVigenciaHasta(desde),
      error: plan.error ?? undefined,
      estimado: false,
    };
  }

  private calcularVigenciaHasta(desde: string): string {
    // Supuesto simple: un año desde la fecha de cotización
    const base = desde ? new Date(desde) : new Date();
    base.setFullYear(base.getFullYear() + 1);
    return base.toISOString();
  }
}

interface RespuestaCotizacion {
  id: number;
  resultado?: Array<ResultadoPlan>;
  fecha_cotizacion?: string;
}

interface ResultadoPlan {
  texto: string;
  producto: string;
  desglose?: { total: { prema: number; iva: number; premio: number } };
  error?: string;
  franquicia?: number;
  codigo_producto?: number;
}
