// ACL Prov_Mercantil_Andina — esqueleto
// Paso 06 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Flujo real: token -> localidad -> vehículo -> cotizar (documentación oficial APIS/MercantilAndina/).

import {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";
import { HttpClient } from "../../../_shared/httpClient.ts";

export class ProvMercantilAndinaACL implements IProveedorACL {
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async cotizar(solicitud: SolicitudCotizacion, signal: AbortSignal): Promise<CotizacionCanonica[]> {
    // TODO: 1. Obtener JWT via POST /credenciales/v2/
    // TODO: 2. (Opcional) Buscar localidad via GET /generales/v1/localidades?q=
    // TODO: 3. (Opcional) Buscar vehículo via GET /vehiculos/v1/?q=&anio=&tipo=AUTO
    // TODO: 4. POST /cotizaciones/v2/auto con body de cotización
    // TODO: 5. Mapear cada elemento de resultado[] a un CotizacionCanonica separado (estimado: false)
    // TODO: 6. Si falla, devolver array con un elemento con error (estimado: true, degradación graceful)
    // toProveedorRequest y toCanonical son privados (no exportados)
    return [];
  }

  private toProveedorRequest(solicitud: SolicitudCotizacion): unknown {
    // TODO: mapear solicitud a contrato wire de Mercantil Andina
    return {};
  }

  private toCanonical(raw: unknown): CotizacionCanonica {
    // TODO: mapear respuesta wire de Mercantil Andina a canónico
    return {
      proveedorId: "prov_mercantil_andina",
      prima: 0,
      moneda: "ARS",
      cobertura: "",
      vigenciaDesde: "",
      vigenciaHasta: "",
      estimado: false,
    };
  }
}