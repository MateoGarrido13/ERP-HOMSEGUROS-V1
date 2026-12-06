import type { ClientesRepo } from "./clientes";
import { ClientesRepoEjemplo } from "./clientes.ejemplo";
import type { DecodificadorPatente } from "./decodificador";
import { DecodificadorPatenteEjemplo } from "./decodificador.ejemplo";

// Punto único de entrada para las pantallas: si cambia la implementación
// (la de Supabase llega con T-10), solo se toca este archivo.
export const clientesRepo: ClientesRepo = new ClientesRepoEjemplo();

// Hoy decodifica con un vehículo fijo (SUP-1). El servicio real se enchufa acá.
export const decodificador: DecodificadorPatente = new DecodificadorPatenteEjemplo();
