import type { RamoCotizacion } from "./estado";

export interface Ramo {
  id: string;
  nombre: string;
  // Solo los ramos habilitados abren el flujo (RN-2). La habilitación por
  // broker (CU-49) todavía no existe: hoy solo Automotor (SUP-2).
  habilitado: boolean;
}

export interface RamoHabilitado extends Ramo {
  id: RamoCotizacion;
  habilitado: true;
}

// Los 8 ramos del broker, en el orden de Figma (CU-09 paso 2).
export const RAMOS: readonly Ramo[] = [
  { id: "automotor", nombre: "Automotor", habilitado: true },
  { id: "hogar", nombre: "Hogar", habilitado: false },
  { id: "consorcio", nombre: "Consorcio", habilitado: false },
  { id: "comercio", nombre: "Comercio", habilitado: false },
  { id: "accidentes-personales", nombre: "Accidentes Personales", habilitado: false },
  { id: "art", nombre: "ART", habilitado: false },
  { id: "responsabilidad-civil", nombre: "Responsabilidad Civil", habilitado: false },
  { id: "vida", nombre: "Vida", habilitado: false },
];

export function esRamoHabilitado(ramo: Ramo): ramo is RamoHabilitado {
  return ramo.habilitado;
}
