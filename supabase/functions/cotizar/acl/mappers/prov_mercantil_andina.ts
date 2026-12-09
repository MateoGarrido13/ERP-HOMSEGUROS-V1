// ACL Prov_Mercantil_Andina — ERP-241
// Wire: APIS/MercantilAndina/REQUEST-COTIZAR-AUTO.md
// Solo HttpClient. Sin imports de otros mappers.

import {
  AppError,
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../../../_shared/types.ts";
import { HttpClient } from "../../../_shared/httpClient.ts";

const PROVEEDOR_ID = "prov_mercantil_andina";
const MARGEN_RENOVACION_MS = 60_000;

const ERROR = {
  ramo: "ramo no soportado por el proveedor",
  postal: "falta el código postal",
  localidadFalta: "falta la localidad",
  noDisponible: "proveedor no disponible",
  localidad: "localidad no encontrada",
  vehiculo: "vehículo no encontrado",
  sinRespuesta: "sin respuesta del proveedor",
} as const;

interface TokenCache {
  access_token: string;
  expiraEn: number;
}

interface ConfigMercantil {
  subscriptionKey: string;
  clientId: string;
  username: string;
  password: string;
  grantType: string;
  productorId: number;
  comision: number;
  bonificacion: number;
}

// Las listas de Mercantil vienen envueltas: { datos: [...], cantidad: n } (medido en apidev, ERP-327).
interface ListaWire<T> {
  datos?: T[];
  cantidad?: number;
}

interface LocalidadWire {
  inder?: number;
  codigoPostal?: number;
  nombre?: string;
  nombreProvincia?: string;
}

interface VehiculoWire {
  infoauto?: number;
}

interface ResultadoPlan {
  texto?: string;
  producto?: string;
  desglose?: { total?: { prima?: number; iva?: number; premio?: number } };
  error?: string;
}

interface RespuestaCotizacion {
  id?: number;
  resultado?: ResultadoPlan[];
  fecha_cotizacion?: string;
}

let tokenCache: TokenCache | null = null;
let renovacionEnVuelo: Promise<string> | null = null;
let nowMs = () => Date.now();

export function resetMercantilTokenCacheForTests(): void {
  tokenCache = null;
  renovacionEnVuelo = null;
}

export function setMercantilNowForTests(fn: () => number): void {
  nowMs = fn;
}

function errorItem(error: string): CotizacionCanonica[] {
  return [
    {
      proveedorId: PROVEEDOR_ID,
      prima: 0,
      moneda: "ARS",
      cobertura: "",
      vigenciaDesde: "",
      vigenciaHasta: "",
      error,
      estimado: true,
    },
  ];
}

function leerEnv(nombre: string): string | undefined {
  const valor = Deno.env.get(nombre);
  if (valor === undefined || valor === "") return undefined;
  return valor;
}

function leerNumero(nombre: string, defecto?: number): number | undefined {
  const crudo = leerEnv(nombre);
  if (crudo === undefined) return defecto;
  const n = Number(crudo);
  if (!Number.isFinite(n)) return undefined;
  return n;
}

function leerConfig(): ConfigMercantil | "invalida" {
  const subscriptionKey = leerEnv("MERCANTIL_SUBSCRIPTION_KEY");
  const clientId = leerEnv("MERCANTIL_CLIENT_ID");
  const username = leerEnv("MERCANTIL_USERNAME");
  const password = leerEnv("MERCANTIL_PASSWORD");
  const apiBase = leerEnv("MERCANTIL_API_BASE");
  const productorId = leerNumero("MERCANTIL_PRODUCTOR_ID");
  const comision = leerNumero("MERCANTIL_COMISION", 10);
  const bonificacion = leerNumero("MERCANTIL_BONIFICACION", 10);
  const grantType = leerEnv("MERCANTIL_GRANT_TYPE") ?? "password";
  if (
    !subscriptionKey ||
    !clientId ||
    !username ||
    !password ||
    !apiBase ||
    productorId === undefined ||
    comision === undefined ||
    bonificacion === undefined
  ) {
    return "invalida";
  }
  return {
    subscriptionKey,
    clientId,
    username,
    password,
    grantType,
    productorId,
    comision,
    bonificacion,
  };
}

function cabecerasAuth(config: ConfigMercantil, token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Ocp-Apim-Subscription-Key": config.subscriptionKey,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function mapearError(err: unknown): string {
  if (err instanceof AppError && err.code === "ABORTED") return ERROR.sinRespuesta;
  return ERROR.noDisponible;
}

const ACENTOS: Record<string, string> = {
  Á: "A", À: "A", Ä: "A", Â: "A",
  É: "E", È: "E", Ë: "E", Ê: "E",
  Í: "I", Ì: "I", Ï: "I", Î: "I",
  Ó: "O", Ò: "O", Ö: "O", Ô: "O",
  Ú: "U", Ù: "U", Ü: "U", Û: "U",
};

// La API de localidades ignora mayúsculas pero no tildes: "Bahía Blanca" devuelve 0 resultados y
// "BAHIA BLANCA" sí. La Ñ se conserva ("NUÑEZ" funciona, "NUNEZ" no). Medido en apidev, ERP-327.
function normalizarNombre(nombre: string): string {
  return nombre
    .trim()
    .toUpperCase()
    .replace(/[ÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛ]/g, (c) => ACENTOS[c] ?? c)
    .replace(/\s+/g, " ");
}

function es401(err: unknown): boolean {
  return err instanceof AppError && err.httpStatus === 401;
}

export class ProvMercantilAndinaACL implements IProveedorACL {
  readonly proveedorId = PROVEEDOR_ID;
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async cotizar(
    solicitud: SolicitudCotizacion,
    signal: AbortSignal,
  ): Promise<CotizacionCanonica[]> {
    try {
      if (solicitud.ramo !== "automotor" || !solicitud.vehiculo) {
        return errorItem(ERROR.ramo);
      }
      if (!solicitud.codigoPostal) {
        return errorItem(ERROR.postal);
      }
      const nombreLocalidad = solicitud.localidad ? normalizarNombre(solicitud.localidad) : "";
      if (!nombreLocalidad) {
        return errorItem(ERROR.localidadFalta);
      }
      const config = leerConfig();
      if (config === "invalida") {
        return errorItem(ERROR.noDisponible);
      }

      const token = await this.obtenerJWT(config, signal);
      // Localidad y vehículo no dependen entre sí: se piden a la vez (ahorra ~1,5 s de la cadena).
      const [localidad, infoauto] = await Promise.all([
        this.buscarLocalidad(config, token, nombreLocalidad, solicitud.codigoPostal, signal),
        solicitud.vehiculo.infoauto !== undefined
          ? Promise.resolve(solicitud.vehiculo.infoauto)
          : this.buscarInfoauto(config, token, solicitud.vehiculo, signal),
      ]);
      if (!localidad) return errorItem(ERROR.localidad);
      if (infoauto === undefined) return errorItem(ERROR.vehiculo);

      const request = this.toProveedorRequest(solicitud, config, localidad, infoauto);
      try {
        return await this.cotizarConToken(config, token, request, signal);
      } catch (err) {
        if (!es401(err) || !tokenCache) throw err;
        tokenCache = null;
        const nuevo = await this.obtenerJWT(config, signal);
        return await this.cotizarConToken(config, nuevo, request, signal);
      }
    } catch (err) {
      return errorItem(mapearError(err));
    }
  }

  private async cotizarConToken(
    config: ConfigMercantil,
    token: string,
    request: unknown,
    signal: AbortSignal,
  ): Promise<CotizacionCanonica[]> {
    const response = await this.httpClient.post<RespuestaCotizacion>(
      "/cotizaciones/v2/auto",
      request,
      signal,
      cabecerasAuth(config, token),
    );
    const resultado = response.resultado ?? [];
    if (resultado.length === 0) {
      return errorItem(ERROR.noDisponible);
    }
    return resultado.map((plan) => this.toCanonical(plan, response));
  }

  private async obtenerJWT(config: ConfigMercantil, signal: AbortSignal): Promise<string> {
    const ahora = nowMs();
    if (tokenCache && ahora < tokenCache.expiraEn - MARGEN_RENOVACION_MS) {
      return tokenCache.access_token;
    }
    if (renovacionEnVuelo) return renovacionEnVuelo;

    renovacionEnVuelo = this.pedirToken(config, signal).finally(() => {
      renovacionEnVuelo = null;
    });
    return renovacionEnVuelo;
  }

  private async pedirToken(config: ConfigMercantil, signal: AbortSignal): Promise<string> {
    const body = new URLSearchParams({
      client_id: config.clientId,
      username: config.username,
      password: config.password,
      grant_type: config.grantType,
    }).toString();

    const response = await this.httpClient.post<{ access_token?: string; expires_in?: number }>(
      "/credenciales/v2/",
      body,
      signal,
      {
        ...cabecerasAuth(config),
        "content-type": "application/x-www-form-urlencoded",
      },
    );

    if (!response.access_token) {
      throw new AppError("token ausente", "TOKEN_PROVEEDOR");
    }

    const expiresInS = response.expires_in ?? 3600;
    tokenCache = {
      access_token: response.access_token,
      expiraEn: nowMs() + expiresInS * 1000,
    };
    return response.access_token;
  }

  private async buscarLocalidad(
    config: ConfigMercantil,
    token: string,
    nombre: string,
    codigoPostal: string,
    signal: AbortSignal,
  ): Promise<LocalidadWire | undefined> {
    const path = `/generales/v1/localidades?q=${encodeURIComponent(nombre)}`;
    const respuesta = await this.httpClient.get<ListaWire<LocalidadWire>>(
      path,
      signal,
      cabecerasAuth(config, token),
    );
    const lista = Array.isArray(respuesta?.datos) ? respuesta.datos : [];
    // La búsqueda es parcial y por nombre ("TANDIL" trae también "EL TANDIL", de Salta): se filtra por CP.
    const cp = Number(codigoPostal);
    const coincidentes = lista.filter((l) => l.codigoPostal === cp && typeof l.inder === "number");
    if (coincidentes.length === 0) return undefined;
    console.log(
      JSON.stringify({
        proveedorId: PROVEEDOR_ID,
        codigoPostal,
        localidades: lista.length,
        coincidentes: coincidentes.length,
      }),
    );
    return coincidentes[0];
  }

  private async buscarInfoauto(
    config: ConfigMercantil,
    token: string,
    vehiculo: NonNullable<SolicitudCotizacion["vehiculo"]>,
    signal: AbortSignal,
  ): Promise<number | undefined> {
    const q = `${vehiculo.marca} ${vehiculo.modelo}`;
    const path =
      `/vehiculos/v1/?q=${encodeURIComponent(q)}&anio=${encodeURIComponent(String(vehiculo.anio))}&tipo=AUTO`;
    const respuesta = await this.httpClient.get<ListaWire<VehiculoWire>>(
      path,
      signal,
      cabecerasAuth(config, token),
    );
    const lista = Array.isArray(respuesta?.datos) ? respuesta.datos : [];
    const primero = lista[0];
    if (!primero || typeof primero.infoauto !== "number") return undefined;
    if (lista.length > 1) {
      // Varias versiones del mismo modelo (3P y 5P): se toma la primera y queda registrado.
      console.log(
        JSON.stringify({
          proveedorId: PROVEEDOR_ID,
          anio: vehiculo.anio,
          versiones: lista.length,
          infoautoElegido: primero.infoauto,
        }),
      );
    }
    return primero.infoauto;
  }

  private toProveedorRequest(
    solicitud: SolicitudCotizacion,
    config: ConfigMercantil,
    localidad: LocalidadWire,
    infoauto: number,
  ): unknown {
    const uso = solicitud.uso === "comercial" ? 2 : 1;
    const cp = Number(solicitud.codigoPostal);
    return {
      localidad: {
        codigo_postal: Number.isFinite(cp) ? cp : localidad.codigoPostal ?? 0,
        id: localidad.inder ?? 0,
      },
      vehiculo: {
        infoauto,
        anio: solicitud.vehiculo?.anio ?? 0,
        uso,
        gnc: solicitud.gnc ?? false,
        rastreo: 0,
      },
      comision: config.comision,
      bonificacion: config.bonificacion,
      periodo: 1,
      cuotas: 1,
      pago: { tipo_pago: "C" },
      ajuste_suma: 0,
      iva: 5,
      desglose: true,
      productor: { id: config.productorId },
    };
  }

  private toCanonical(plan: ResultadoPlan, response: RespuestaCotizacion): CotizacionCanonica {
    const desde = response.fecha_cotizacion ?? "";
    return {
      proveedorId: PROVEEDOR_ID,
      prima: plan.desglose?.total?.premio ?? 0,
      moneda: "ARS",
      cobertura: plan.texto ?? plan.producto ?? "",
      vigenciaDesde: desde,
      vigenciaHasta: this.calcularVigenciaHasta(desde),
      estimado: false,
    };
  }

  private calcularVigenciaHasta(desde: string): string {
    const base = desde ? new Date(desde) : new Date();
    if (Number.isNaN(base.getTime())) {
      const fallback = new Date();
      fallback.setUTCMonth(fallback.getUTCMonth() + 1);
      return fallback.toISOString();
    }
    base.setUTCMonth(base.getUTCMonth() + 1);
    return base.toISOString();
  }
}
