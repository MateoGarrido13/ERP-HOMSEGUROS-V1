import type { ClientesRepo } from "./clientes";
import { ClientesRepoRemoto } from "./clientes.remoto";

// Punto único de entrada para las pantallas (que corren en el navegador): la
// consulta real sale por Server Actions hacia ClientesRepoSupabase. La
// implementación de ejemplo (clientes.ejemplo.ts) queda para las pruebas.
export const clientesRepo: ClientesRepo = new ClientesRepoRemoto();
