"use server";

import { verifySession } from "../auth/dal";
import type { ClienteDetalle, ClienteResumen } from "./clientes";
import { ClientesRepoSupabase } from "./clientes.supabase";

// Server Actions que usan los componentes de cliente (spec 8: la consulta se
// arma en el servidor). Los argumentos vienen del navegador y no son
// confiables: cada acción valida la sesión y el rol antes de leer, y el
// alcance (el productor) sale de la sesión, nunca de un argumento.
async function repoDelPas(): Promise<ClientesRepoSupabase> {
  const sesion = await verifySession();
  if (sesion.rol !== "pas") throw new Error("Sin permiso");
  return new ClientesRepoSupabase();
}

export async function listarClientesAccion(): Promise<ClienteResumen[]> {
  return (await repoDelPas()).listarClientesDelProductor();
}

export async function obtenerClienteAccion(id: string): Promise<ClienteDetalle | null> {
  if (typeof id !== "string") return null;
  return (await repoDelPas()).obtenerCliente(id);
}

export async function buscarPorDocumentoAccion(
  tipoDocumento: string,
  numeroDocumento: string,
): Promise<ClienteResumen | null> {
  if (typeof tipoDocumento !== "string" || typeof numeroDocumento !== "string") return null;
  return (await repoDelPas()).buscarPorDocumentoEnMiCartera(tipoDocumento, numeroDocumento);
}
