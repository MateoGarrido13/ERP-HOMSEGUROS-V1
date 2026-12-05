// Servicios de dominio por ramo. Delegación al Orquestador; no importan mappers.
// ADR-011: el servicio no recibe el cliente de base. Persistencia diferida vía puerto.

import { SolicitudCotizacion, CotizacionCanonica } from "../_shared/types.ts";
import { Orquestador } from "./orquestador.ts";

export interface ICotizacionRepository {
  registrarCotizaciones(
    solicitud: SolicitudCotizacion,
    cotizaciones: CotizacionCanonica[]
  ): Promise<void>;
}

export class CotizacionRepositoryStub implements ICotizacionRepository {
  async registrarCotizaciones(
    _solicitud: SolicitudCotizacion,
    _cotizaciones: CotizacionCanonica[]
  ): Promise<void> {
    // TODO persistencia diferida — no ejecutado en v1
  }
}

export class ServicioAutomotor {
  orquestador: Orquestador;
  repository: ICotizacionRepository;

  constructor(
    orquestador: Orquestador,
    repository: ICotizacionRepository = new CotizacionRepositoryStub()
  ) {
    this.orquestador = orquestador;
    this.repository = repository;
  }

  async cotizar(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]> {
    return this.orquestador.cotizarEnParalelo(solicitud);
  }

  private async registrarCotizaciones(
    _solicitud: SolicitudCotizacion,
    _cotizaciones: CotizacionCanonica[]
  ): Promise<void> {
    // TODO persistencia diferida — no ejecutado en v1
  }
}

export class ServicioHogar {
  orquestador: Orquestador;
  repository: ICotizacionRepository;

  constructor(
    orquestador: Orquestador,
    repository: ICotizacionRepository = new CotizacionRepositoryStub()
  ) {
    this.orquestador = orquestador;
    this.repository = repository;
  }

  async cotizar(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]> {
    return this.orquestador.cotizarEnParalelo(solicitud);
  }

  private async registrarCotizaciones(
    _solicitud: SolicitudCotizacion,
    _cotizaciones: CotizacionCanonica[]
  ): Promise<void> {
    // TODO persistencia diferida — no ejecutado en v1
  }
}
