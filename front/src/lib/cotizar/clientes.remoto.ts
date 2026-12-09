import type { ClienteDetalle, ClienteResumen, ClientesRepo } from "./clientes";
import { buscarPorDocumentoAccion, listarClientesAccion, obtenerClienteAccion } from "./clientes.acciones";

// ClientesRepo para componentes de cliente: cada método llama a una Server
// Action, así que la consulta a la base corre en el servidor (spec 8). No
// importa el SDK de Supabase.
export class ClientesRepoRemoto implements ClientesRepo {
  listarClientesDelProductor(): Promise<ClienteResumen[]> {
    return listarClientesAccion();
  }

  obtenerCliente(id: string): Promise<ClienteDetalle | null> {
    return obtenerClienteAccion(id);
  }

  buscarPorDocumentoEnMiCartera(tipoDocumento: string, numeroDocumento: string): Promise<ClienteResumen | null> {
    return buscarPorDocumentoAccion(tipoDocumento, numeroDocumento);
  }
}
