import { normalizarDocumento, type ClienteDetalle, type ClienteResumen, type RamoPoliza } from "./clientes";

// Fila de `clientes_del_productor()` (migración 20261204120000).
export interface FilaClienteResumen {
  id: number;
  nombre: string;
  apellido: string;
  tipo_documento_sigla: string;
  numero_documento: string;
  localidad: string | null;
  ramo: string | null;
  cantidad_polizas: number;
}

// Fila de `asegurado` que lee `obtenerCliente` (política asegurado_select_propio).
export interface FilaClienteDetalle {
  id: number;
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  tipo_documento_sigla: string;
  numero_documento: string;
}

const RAMOS: readonly string[] = ["HO", "AU", "CO", "CC"];

// Con CUIT la razón social vive en `apellido` (comentario del esquema).
function nombreCompleto(tipoDocumento: string, nombre: string, apellido: string): string {
  if (tipoDocumento === "CUIT") return (apellido.trim() || nombre.trim());
  return [nombre.trim(), apellido.trim()].filter(Boolean).join(" ");
}

export function aResumen(fila: FilaClienteResumen): ClienteResumen {
  return {
    id: String(fila.id),
    nombre: nombreCompleto(fila.tipo_documento_sigla, fila.nombre, fila.apellido),
    ramo: fila.ramo && RAMOS.includes(fila.ramo) ? (fila.ramo as RamoPoliza) : undefined,
    localidad: fila.localidad?.trim() || undefined,
    cantidadPolizas: fila.cantidad_polizas,
  };
}

export function aDetalle(fila: FilaClienteDetalle): ClienteDetalle {
  return {
    id: String(fila.id),
    nombre: nombreCompleto(fila.tipo_documento_sigla, fila.nombre, fila.apellido),
    tipoDocumento: fila.tipo_documento_sigla,
    numeroDocumento: fila.numero_documento,
    email: fila.email?.trim() || undefined,
    telefono: fila.telefono?.trim() || undefined,
  };
}

// El documento se guarda ya normalizado, pero se compara normalizando ambos lados.
export function buscarDocumento(
  filas: readonly FilaClienteResumen[],
  tipoDocumento: string,
  numeroDocumento: string,
): ClienteResumen | null {
  const buscado = normalizarDocumento(tipoDocumento, numeroDocumento);
  const fila = filas.find(
    (f) =>
      f.tipo_documento_sigla === tipoDocumento &&
      normalizarDocumento(f.tipo_documento_sigla, f.numero_documento) === buscado,
  );
  return fila ? aResumen(fila) : null;
}
