// Handler HTTP: validación DTO (ADR-007) + dispatch por ramo + composición por request.
// Envelope ADR-005. El flujo de cotización no usa Not Implemented.

import {
  CotizacionCanonica,
  SolicitudCotizacion,
} from "../_shared/types.ts";
import { getOrCreateCB } from "../_shared/circuitBreaker.ts";
import { HttpClient } from "../_shared/httpClient.ts";
import { Orquestador } from "./orquestador.ts";
import { ServicioAutomotor, ServicioHogar } from "./servicio.ts";
import { ProvMercantilAndinaACL } from "./acl/mappers/prov_mercantil_andina.ts";

const RAMOS = new Set(["automotor", "hogar"]);
const COBERTURAS = new Set(["terceros", "terceros_completo", "todo_riesgo"]);
const TIPOS_PROPIEDAD = new Set(["casa", "departamento", "consorcio", "comercio"]);

export interface CotizarPuerto {
  cotizar(solicitud: SolicitudCotizacion): Promise<CotizacionCanonica[]>;
}

export interface HandleCotizarDeps {
  automotor?: CotizarPuerto;
  hogar?: CotizarPuerto;
}

function json(status: number, payload: unknown, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
}

function errorDe(status: number, code: string, extraHeaders?: Record<string, string>): Response {
  return json(status, { error: { code } }, extraHeaders);
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function clavesPermitidas(valor: Record<string, unknown>, permitidas: readonly string[]): boolean {
  return Object.keys(valor).every((clave) => permitidas.includes(clave));
}

function esTexto(valor: unknown): valor is string {
  return typeof valor === "string";
}

function esNumero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor);
}

function conductorValido(valor: unknown): boolean {
  if (!esRegistro(valor) || !clavesPermitidas(valor, ["dni", "fechaNacimiento"])) return false;
  return esTexto(valor.dni) && esTexto(valor.fechaNacimiento);
}

function vehiculoValido(valor: unknown): boolean {
  if (!esRegistro(valor) || !clavesPermitidas(valor, ["marca", "modelo", "anio", "patente"])) {
    return false;
  }
  return esTexto(valor.marca) && esTexto(valor.modelo) && esNumero(valor.anio) && esTexto(valor.patente);
}

function inmuebleValido(valor: unknown): boolean {
  if (!esRegistro(valor) || !clavesPermitidas(valor, ["direccion", "tipoPropiedad", "anioConstruccion"])) {
    return false;
  }
  if (!esTexto(valor.direccion) || typeof valor.tipoPropiedad !== "string" || !TIPOS_PROPIEDAD.has(valor.tipoPropiedad)) {
    return false;
  }
  return valor.anioConstruccion === undefined || esNumero(valor.anioConstruccion);
}

function solicitudValida(body: unknown): body is SolicitudCotizacion {
  if (!esRegistro(body) || !clavesPermitidas(body, ["ramo", "conductor", "coberturaDeseada", "vehiculo", "inmueble"])) {
    return false;
  }
  if (typeof body.ramo !== "string" || !RAMOS.has(body.ramo)) return false;
  if (typeof body.coberturaDeseada !== "string" || !COBERTURAS.has(body.coberturaDeseada)) return false;
  if (!conductorValido(body.conductor)) return false;
  if (body.vehiculo !== undefined && !vehiculoValido(body.vehiculo)) return false;
  if (body.inmueble !== undefined && !inmuebleValido(body.inmueble)) return false;
  return true;
}

export function aclsAutomotorPorDefecto(http: HttpClient): ProvMercantilAndinaACL[] {
  return [new ProvMercantilAndinaACL(http)];
}

function servicioAutomotorPorDefecto(): CotizarPuerto {
  const baseUrl = Deno.env.get("MERCANTIL_API_BASE") ?? "https://apidev.mercantilandina.com.ar";
  const http = new HttpClient(baseUrl, getOrCreateCB("prov_mercantil_andina"));
  return new ServicioAutomotor(new Orquestador(aclsAutomotorPorDefecto(http)));
}

function servicioHogarPorDefecto(): CotizarPuerto {
  return new ServicioHogar(new Orquestador([]));
}

export async function handleCotizar(
  req: Request,
  deps: HandleCotizarDeps = {}
): Promise<Response> {
  if (req.method !== "POST") {
    return errorDe(405, "METODO_NO_PERMITIDO", { allow: "POST" });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorDe(400, "BODY_INVALIDO");
  }

  if (!solicitudValida(body)) {
    return errorDe(400, "SOLICITUD_INVALIDA");
  }

  const servicio = body.ramo === "automotor"
    ? (deps.automotor ?? servicioAutomotorPorDefecto())
    : (deps.hogar ?? servicioHogarPorDefecto());

  const cotizaciones = await servicio.cotizar(body);
  return json(200, cotizaciones);
}
