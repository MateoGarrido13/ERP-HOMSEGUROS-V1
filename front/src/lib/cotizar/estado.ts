// Estado de la cotización en curso (spec ERP-87/89, 4 y SUP-3): vive solo en
// la memoria del navegador, nunca se escribe en base ni en almacenamiento
// persistente. Recargar la pantalla lo pierde (CU-12, guardar y retomar, está
// diferido). Este módulo es puro: el componente que lo guarda en React está
// en `components/cotizar/cotizacion-provider.tsx`.

import type { ResultadoHub } from "./hub";
import type { VehiculoCotizacion } from "./vehiculo";

// Hoy solo Automotor está habilitado (SUP-2); se amplía cuando se habiliten más ramos.
export type RamoCotizacion = "automotor";

// Un cliente existente trae su `id`; uno nuevo todavía no existe en base
// (se persiste recién en CU-14). A un cliente existente le pueden faltar el
// email o el teléfono y se cotiza igual (RN-10).
export interface ClienteCotizacion {
  id?: string;
  nombre: string;
  tipoDocumento: string;
  numeroDocumento: string;
  email?: string;
  telefono?: string;
}

export interface EstadoCotizacion {
  ramo: RamoCotizacion | null;
  cliente: ClienteCotizacion | null;
  // El riesgo depende del cliente: cambiar de cliente o de ramo lo borra (ERP-101).
  vehiculo: VehiculoCotizacion | null;
  // Lo que respondió el hub al consultar este vehículo (ERP-330, D-6). Ausente mientras no hay respuesta.
  // Depende del vehículo: cambiar de ramo, cliente o vehículo lo borra.
  resultado?: ResultadoHub;
}

export type AccionCotizacion =
  | { tipo: "elegirRamo"; ramo: RamoCotizacion }
  | { tipo: "elegirCliente"; cliente: ClienteCotizacion }
  | { tipo: "quitarCliente" }
  | { tipo: "cargarVehiculo"; vehiculo: VehiculoCotizacion }
  | { tipo: "quitarVehiculo" }
  // `para` es el vehículo que se consultó: si mientras tanto cambió o se quitó, la respuesta llega tarde y se ignora.
  | { tipo: "guardarResultado"; para: VehiculoCotizacion; resultado: ResultadoHub }
  | { tipo: "quitarResultado" }
  | { tipo: "descartar" };

export const estadoInicial: EstadoCotizacion = { ramo: null, cliente: null, vehiculo: null };

// El estado sin la respuesta del hub: todo cambio de ramo, cliente o vehículo la invalida.
function sinResultado({ ramo, cliente, vehiculo }: EstadoCotizacion): EstadoCotizacion {
  return { ramo, cliente, vehiculo };
}

export function reducirCotizacion(estado: EstadoCotizacion, accion: AccionCotizacion): EstadoCotizacion {
  switch (accion.tipo) {
    // Cada cotización es de un solo ramo: elegir uno empieza de cero (RN-3, RN-5).
    case "elegirRamo":
      return { ramo: accion.ramo, cliente: null, vehiculo: null };
    case "elegirCliente":
      return { ...sinResultado(estado), cliente: accion.cliente, vehiculo: null };
    // "Elegir otro cliente": el ramo sigue.
    case "quitarCliente":
      return { ...sinResultado(estado), cliente: null, vehiculo: null };
    // `cargarVehiculo` recibe un vehículo ya validado por el formulario.
    case "cargarVehiculo":
      return { ...sinResultado(estado), vehiculo: accion.vehiculo };
    case "quitarVehiculo":
      return { ...sinResultado(estado), vehiculo: null };
    case "guardarResultado":
      return estado.vehiculo === accion.para ? { ...estado, resultado: accion.resultado } : estado;
    case "quitarResultado":
      return sinResultado(estado);
    case "descartar":
      return estadoInicial;
  }
}

// Entrar a una pantalla del flujo (`/cotizar/...`) sin ramo elegido, o
// recargar a mitad del flujo, lleva a "Elegí la cobertura" (CA-19).
export function rutaDeRedireccion(pathname: string, ramo: RamoCotizacion | null): string | null {
  if (ramo) return null;
  const dentroDelFlujo = pathname.startsWith("/cotizar/") && pathname !== "/cotizar/";
  return dentroDelFlujo ? "/cotizar" : null;
}
