// Servicio de dominio — esqueleto
// Paso 04 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Delegada en Orquestador; no importa mappers ni conoce proveedores.

import { SolicitudCotizacion, CotizacionCanonica } from "../_shared/types.ts";
import { Orquestador } from "./orquestador.ts";

export class ServicioCotizacion {
  supabase: unknown; // SupabaseClient — guardado para persistencia diferida
  orquestador: Orquestador;

  constructor(supabase: unknown, orquestador: Orquestador) {
    this.supabase = supabase;
    this.orquestador = orquestador;
  }

  async cotizar(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]> {
    // Delegar en orquestador.cotizarEnParalelo
    return this.orquestador.cotizarEnParalelo(solicitud);
  }

  private async registrarCotizaciones(): Promise<void> {
    // TODO persistencia diferida — no ejecutado en v1
  }
}