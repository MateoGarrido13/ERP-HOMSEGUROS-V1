// Handler HTTP con validación del DTO — esqueleto
// Paso 03 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Rechaza métodos != POST (405), parsea JSON (400), valida forma (400), responde 501 si válido.

import { AppError } from "../_shared/types.ts";

const RAMOS = new Set(["automotor", "hogar"]);
const COBERTURAS = new Set(["terceros", "terceros_completo", "todo_riesgo"]);
const TIPOS_PROPIEDAD = new Set(["casa", "departamento", "consorcio", "comercio"]);

function json(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function errorDe(message: string, code: string): Response {
  const error = new AppError(message, code);
  return json(400, { error: error.message, code: error.code });
}

function esRegistro(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clavesPermitidas(value: Record<string, unknown>, permitidas: readonly string[]): boolean {
  return Object.keys(value).every((clave) => permitidas.includes(clave));
}

function esTexto(value: unknown): value is string {
  return typeof value === "string";
}

function esNumero(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function conductorValido(value: unknown): boolean {
  if (!esRegistro(value) || !clavesPermitidas(value, ["dni", "fechaNacimiento"])) return false;
  return esTexto(value.dni) && esTexto(value.fechaNacimiento);
}

function vehiculoValido(value: unknown): boolean {
  if (!esRegistro(value) || !clavesPermitidas(value, ["marca", "modelo", "anio", "patente"])) {
    return false;
  }
  return esTexto(value.marca) && esTexto(value.modelo) && esNumero(value.anio) && esTexto(value.patente);
}

function inmuebleValido(value: unknown): boolean {
  if (!esRegistro(value) || !clavesPermitidas(value, ["direccion", "tipoPropiedad", "anioConstruccion"])) {
    return false;
  }
  if (!esTexto(value.direccion) || typeof value.tipoPropiedad !== "string" || !TIPOS_PROPIEDAD.has(value.tipoPropiedad)) {
    return false;
  }
  return value.anioConstruccion === undefined || esNumero(value.anioConstruccion);
}

function solicitudValida(body: unknown): boolean {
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

export async function handleCotizar(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return json(405, { error: "method not allowed" });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorDe("body invalido", "BODY_INVALIDO");
  }

  if (!solicitudValida(body)) {
    return errorDe("solicitud invalida", "SOLICITUD_INVALIDA");
  }

  return json(501, { error: "not implemented" });
}
