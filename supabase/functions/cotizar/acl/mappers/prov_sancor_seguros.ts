// ACL Prov_Sancor_Seguros — mockeado, sin API real integrada (paso 06b)

import {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";
import { HttpClient } from "../../../_shared/httpClient.ts";

export class ProvSancorSegurosACL implements IProveedorACL {
  readonly proveedorId = "prov_sancor_seguros";
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async cotizar(
    solicitud: SolicitudCotizacion,
    signal: AbortSignal
  ): Promise<CotizacionCanonica[]> {
    if (signal.aborted) {
      return [
        {
          proveedorId: "prov_sancor_seguros",
          prima: 0,
          moneda: "ARS",
          cobertura: "No disponible",
          vigenciaDesde: "",
          vigenciaHasta: "",
          error: "aborted",
          estimado: true,
        },
      ];
    }

    return [
      {
        proveedorId: "prov_sancor_seguros",
        prima: 0,
        moneda: "ARS",
        cobertura: "No disponible",
        vigenciaDesde: "",
        vigenciaHasta: "",
        error: "No disponible",
        estimado: true,
      },
    ];
  }

  private toProveedorRequest(solicitud: SolicitudCotizacion): unknown {
    return {};
  }

  private toCanonical(raw: unknown): CotizacionCanonica {
    return {
      proveedorId: "prov_sancor_seguros",
      prima: 0,
      moneda: "ARS",
      cobertura: "No disponible",
      vigenciaDesde: "",
      vigenciaHasta: "",
      error: "No disponible",
      estimado: true,
    };
  }
}
