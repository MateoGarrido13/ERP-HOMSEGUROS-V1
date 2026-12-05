import {
  normalizarDocumento,
  type ClienteDetalle,
  type ClienteResumen,
  type ClientesRepo,
} from "./clientes";

interface ClienteEjemplo extends ClienteDetalle {
  ramo?: ClienteResumen["ramo"];
  localidad?: string;
  cantidadPolizas: number;
}

// Datos sintéticos de desarrollo (los de Figma). No son personas reales. Se
// reemplazan por la implementación de Supabase cuando la migración esté aplicada.
export const CLIENTES_EJEMPLO: readonly ClienteEjemplo[] = [
  {
    id: "c-1",
    nombre: "Andrés Molina",
    tipoDocumento: "DNI",
    numeroDocumento: "30123456",
    email: "andres.molina@ejemplo.com",
    telefono: "+54 9 341 555 0101",
    ramo: "AU",
    localidad: "Rosario",
    cantidadPolizas: 1,
  },
  {
    id: "c-2",
    nombre: "Sofía Ruiz",
    tipoDocumento: "DNI",
    numeroDocumento: "27456789",
    email: "sofia.ruiz@ejemplo.com",
    telefono: "+54 9 351 555 0102",
    ramo: "HO",
    localidad: "Córdoba",
    cantidadPolizas: 1,
  },
  {
    id: "c-3",
    nombre: "Lucía Fernández",
    tipoDocumento: "DNI",
    numeroDocumento: "33987654",
    email: "lucia.fernandez@ejemplo.com",
    telefono: "+54 9 341 555 0103",
    cantidadPolizas: 2,
  },
  // Sin localidad, email ni teléfono: cubre "solo el ramo" y "No cargado".
  {
    id: "c-4",
    nombre: "Distribuidora Del Sur S.A.",
    tipoDocumento: "CUIT",
    numeroDocumento: "30712345678",
    ramo: "CC",
    cantidadPolizas: 1,
  },
];

const aResumen = ({ id, nombre, ramo, localidad, cantidadPolizas }: ClienteEjemplo): ClienteResumen => ({
  id,
  nombre,
  ramo,
  localidad,
  cantidadPolizas,
});

const aDetalle = ({ id, nombre, tipoDocumento, numeroDocumento, email, telefono }: ClienteEjemplo): ClienteDetalle => ({
  id,
  nombre,
  tipoDocumento,
  numeroDocumento,
  email,
  telefono,
});

export class ClientesRepoEjemplo implements ClientesRepo {
  constructor(private readonly clientes: readonly ClienteEjemplo[] = CLIENTES_EJEMPLO) {}

  async listarClientesDelProductor(): Promise<ClienteResumen[]> {
    return this.clientes.map(aResumen);
  }

  async obtenerCliente(id: string): Promise<ClienteDetalle | null> {
    const cliente = this.clientes.find((c) => c.id === id);
    return cliente ? aDetalle(cliente) : null;
  }

  async buscarPorDocumentoEnMiCartera(tipoDocumento: string, numeroDocumento: string): Promise<ClienteResumen | null> {
    const buscado = normalizarDocumento(tipoDocumento, numeroDocumento);
    const cliente = this.clientes.find(
      (c) => c.tipoDocumento === tipoDocumento && normalizarDocumento(c.tipoDocumento, c.numeroDocumento) === buscado,
    );
    return cliente ? aResumen(cliente) : null;
  }
}
