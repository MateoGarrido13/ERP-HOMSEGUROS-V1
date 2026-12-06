import type { DecodificadorPatente, VehiculoDecodificado } from "./decodificador";

// Dato sintético de desarrollo (el de Figma y el prototipo). Devuelve siempre
// el mismo vehículo, así que el camino «no decodifica» no se ve en la app y se
// prueba con un doble. Se reemplaza por el servicio real (SUP-1).
export const VEHICULO_EJEMPLO: VehiculoDecodificado = {
  marca: "Chevrolet",
  modelo: "Onix 1.2 LT",
  anio: 2021,
};

export class DecodificadorPatenteEjemplo implements DecodificadorPatente {
  async decodificar(): Promise<VehiculoDecodificado | null> {
    return { ...VEHICULO_EJEMPLO };
  }
}
