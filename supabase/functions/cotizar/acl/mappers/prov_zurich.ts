// ACL Prov_Zurich — mockeado, sin API real integrada (paso 06c)

import {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";
import { HttpClient } from "../../../_shared/httpClient.ts";

export class ProvZurichACL implements IProveedorACL {
  readonly proveedorId = "prov_zurich";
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
          proveedorId: "prov_zurich",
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
        proveedorId: "prov_zurich",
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
      proveedorId: "prov_zurich",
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
