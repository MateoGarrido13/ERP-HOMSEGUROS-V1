// Servicio de dominio — paso 04
// Una sola clase; el ramo viaja en SolicitudCotizacion. No importa mappers.
// supabase se guarda para persistencia diferida; cotizar no lo usa (ADR-011).

import { SolicitudCotizacion, CotizacionCanonica } from "../_shared/types.ts";
import { Orquestador } from "./orquestador.ts";

export type SupabaseClient = unknown;

export class ServicioCotizacion {
  supabase: SupabaseClient;
  orquestador: Orquestador;

  constructor(supabase: SupabaseClient, orquestador: Orquestador) {
    this.supabase = supabase;
    this.orquestador = orquestador;
  }

  async cotizar(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]> {
    return this.orquestador.cotizarEnParalelo(solicitud);
  }

  private async registrarCotizaciones(
    _solicitud: SolicitudCotizacion,
    _cotizaciones: CotizacionCanonica[]
  ): Promise<void> {
    // TODO persistencia diferida
  }
}
