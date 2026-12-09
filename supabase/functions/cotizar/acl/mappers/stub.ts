// StubACL — sin HttpClient ni red (paso 09, walking skeleton)

import {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";

export class StubACL implements IProveedorACL {
  readonly proveedorId = "stub";

  async cotizar(
    solicitud: SolicitudCotizacion,
    signal: AbortSignal
  ): Promise<CotizacionCanonica[]> {
    if (signal.aborted) {
      return [
        {
          proveedorId: "stub",
          prima: 0,
          moneda: "ARS",
          cobertura: "",
          vigenciaDesde: "",
          vigenciaHasta: "",
          error: "aborted",
          estimado: true,
        },
      ];
    }

    return [
      {
        proveedorId: "stub",
        prima: 1000,
        moneda: "ARS",
        cobertura: solicitud.coberturaDeseada ?? "",
        vigenciaDesde: "2026-01-01T00:00:00-03:00",
        vigenciaHasta: "2026-12-31T23:59:59-03:00",
        estimado: true,
      },
    ];
  }
}
