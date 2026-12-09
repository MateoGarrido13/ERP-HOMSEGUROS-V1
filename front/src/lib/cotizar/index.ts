import type { ClientesRepo } from "./clientes";
import { ClientesRepoRemoto } from "./clientes.remoto";
import type { DecodificadorPatente } from "./decodificador";
import { DecodificadorPatenteEjemplo } from "./decodificador.ejemplo";

// Punto único de entrada para las pantallas (que corren en el navegador): la
// consulta real sale por Server Actions hacia ClientesRepoSupabase. La
// implementación de ejemplo (clientes.ejemplo.ts) queda para las pruebas.
export const clientesRepo: ClientesRepo = new ClientesRepoRemoto();

// Hoy decodifica con un vehículo fijo (SUP-1). El servicio real se enchufa acá.
export const decodificador: DecodificadorPatente = new DecodificadorPatenteEjemplo();
