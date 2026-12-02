import type { ClienteCotizacion } from "./estado";

// Código de ramo de `poliza.tipo` (esquema: HO hogar, AU automotor, CO consorcio, CC comercio).
export type RamoPoliza = "HO" | "AU" | "CO" | "CC";

export const NOMBRE_RAMO_POLIZA: Record<RamoPoliza, string> = {
  HO: "Hogar",
  AU: "Automotor",
  CO: "Consorcio",
  CC: "Comercio",
};

// Fila de "Elegí el cliente" (spec 4.4). `ramo` es el de su póliza; si tiene
// varias, la lista muestra la cantidad en lugar del ramo.
export interface ClienteResumen {
  id: string;
  nombre: string;
  ramo?: RamoPoliza;
  localidad?: string;
  cantidadPolizas: number;
}

// Datos que la cotización carga al elegir un cliente existente (CA-14). Email
// y teléfono pueden faltar (RN-10).
export type ClienteDetalle = ClienteCotizacion & { id: string };

// Contrato de lectura de clientes del PAS (spec 4.4). Solo lee: ninguna
// operación escribe en base. El productor sale siempre de la sesión, nunca de
// un parámetro, y la base acota toda lectura a sus clientes (RLS).
export interface ClientesRepo {
  listarClientesDelProductor(): Promise<ClienteResumen[]>;
  obtenerCliente(id: string): Promise<ClienteDetalle | null>;
  buscarPorDocumentoEnMiCartera(tipoDocumento: string, numeroDocumento: string): Promise<ClienteResumen | null>;
}

// Mismo criterio que el CHECK de `asegurado`: DNI y CUIT solo con dígitos; los
// demás tipos, recortados y en mayúsculas. Se aplica antes de comparar.
export function normalizarDocumento(tipoDocumento: string, numeroDocumento: string): string {
  if (tipoDocumento === "DNI" || tipoDocumento === "CUIT") return numeroDocumento.replace(/\D/g, "");
  return numeroDocumento.trim().toUpperCase();
}

// Segunda línea de la fila (CA-11): "N pólizas" si tiene más de una; si no,
// "Ramo · Localidad", o solo el ramo (o solo la localidad) si falta el otro.
export function descripcionCliente(cliente: ClienteResumen): string {
  if (cliente.cantidadPolizas > 1) return `${cliente.cantidadPolizas} pólizas`;
  const ramo = cliente.ramo ? NOMBRE_RAMO_POLIZA[cliente.ramo] : undefined;
  return [ramo, cliente.localidad].filter(Boolean).join(" · ");
}
