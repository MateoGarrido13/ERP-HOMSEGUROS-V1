import type { SolicitudHub } from "./hub";
import type { VehiculoCotizacion } from "./vehiculo";

// Arma lo que se le manda al hub desde el vehículo ya validado por el formulario (ERP-330).
// Función pura. Elige las claves una por una a propósito: el hub rechaza con 400 las
// propiedades que no conoce, así que un campo nuevo del vehículo no puede colarse solo.
export function armarSolicitudHub(vehiculo: VehiculoCotizacion): SolicitudHub {
  return {
    ramo: "automotor",
    vehiculo: {
      marca: vehiculo.marca,
      modelo: vehiculo.modelo,
      anio: vehiculo.anio,
      patente: vehiculo.patente,
    },
    codigoPostal: vehiculo.codigoPostal,
    localidad: vehiculo.localidad,
    uso: vehiculo.uso,
    gnc: vehiculo.gnc,
    ceroKm: vehiculo.ceroKm,
    sumaAsegurada: vehiculo.sumaAsegurada,
  };
}
