import {
  LOCALIDAD_MAXIMA,
  USOS,
  resolverFormularioVehiculo,
  type UsoVehiculo,
  type VehiculoCotizacion,
} from "./vehiculo";

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esUso(valor: unknown): valor is UsoVehiculo {
  return typeof valor === "string" && (USOS as readonly string[]).includes(valor);
}

// Revalida en el servidor un vehículo que llegó del navegador (ERP-330). El formulario ya lo validó,
// pero una Server Action se puede invocar sin pasar por la pantalla: la entrada no es confiable.
// Devuelve el vehículo normalizado y solo con sus claves, o null si algo no cierra. Reusa las reglas
// del formulario (`resolverFormularioVehiculo`) en vez de repetirlas.
export function vehiculoDesdeEntrada(entrada: unknown, anioActual: number): VehiculoCotizacion | null {
  if (!esRegistro(entrada)) return null;
  const { patente, marca, modelo, anio, codigoPostal, localidad, uso, gnc, ceroKm, sumaAsegurada } = entrada;

  // Los tipos se comprueban antes de convertir: `String(5)` pasaría por texto en el formulario.
  if (typeof patente !== "string" || typeof marca !== "string" || typeof modelo !== "string") return null;
  if (typeof codigoPostal !== "string" || typeof localidad !== "string") return null;
  if (typeof anio !== "number" || typeof sumaAsegurada !== "number") return null;
  if (!esUso(uso) || typeof gnc !== "boolean" || typeof ceroKm !== "boolean") return null;
  // El hub rechaza una localidad de más de 100 caracteres.
  if (localidad.trim().length > LOCALIDAD_MAXIMA) return null;

  const resultado = resolverFormularioVehiculo(
    patente,
    {
      marca,
      modelo,
      anio: String(anio),
      codigoPostal,
      localidad,
      sumaAsegurada: String(sumaAsegurada),
      uso,
      gnc,
      ceroKm,
    },
    anioActual,
  );
  return resultado.tipo === "valido" ? resultado.vehiculo : null;
}
