// Orquestador de fan-out — esqueleto
// Paso 05 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Llama a cada IProveedorACL en paralelo con Promise.allSettled + AbortController (4s).

import { SolicitudCotizacion, CotizacionCanonica, IProveedorACL } from "../_shared/types.ts";

export class Orquestador {
  proveedores: IProveedorACL[];

  constructor(proveedores: IProveedorACL[]) {
    this.proveedores = proveedores;
  }

  async cotizarEnParalelo(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]> {
    // TODO: implementar AbortController con abort a 4000 ms
    // TODO: llamar proveedor.cotizar(solicitud, signal) para cada proveedor
    // TODO: Promise.allSettled (nunca Promise.all)
    // TODO: mapear fulfilled -> array, rejected -> un elemento con error
    // TODO: flat (aplanar) todos los arrays en uno solo
    // TODO: finally clearTimeout
    return [];
  }
}