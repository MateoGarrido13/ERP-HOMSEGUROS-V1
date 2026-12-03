import type { ClientesRepo } from "./clientes";
import { ClientesRepoEjemplo } from "./clientes.ejemplo";

// Punto único de entrada para las pantallas: si cambia la implementación
// (la de Supabase llega con T-10), solo se toca este archivo.
export const clientesRepo: ClientesRepo = new ClientesRepoEjemplo();
