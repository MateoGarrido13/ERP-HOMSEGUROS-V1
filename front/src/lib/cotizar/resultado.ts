import type { PlanCotizado, ResultadoHub } from "./hub";

// Qué muestra la pantalla del resultado (Figma, página «Temporales»). Una por cada estado dibujado.
export type VistaResultado =
  | { tipo: "cargando" }
  // Todos los planes se cotizaron.
  | { tipo: "con_planes"; planes: PlanCotizado[] }
  // Algunos se cotizaron y otros fallaron: se ven los que respondieron y se puede reintentar.
  | { tipo: "parcial"; planes: PlanCotizado[] }
  // La compañía respondió pero ningún plan se pudo cotizar; cada uno trae su motivo.
  | { tipo: "error_compania"; planes: PlanCotizado[] }
  // No hay planes ni motivos: la lista vino vacía o el hub respondió con un error.
  | { tipo: "ninguna" }
  // Se cortó la consulta entera: sin red o se agotó la espera.
  | { tipo: "sin_conexion" };

export function vistaDeResultado(resultado: ResultadoHub | null): VistaResultado {
  if (resultado === null) return { tipo: "cargando" };
  switch (resultado.tipo) {
    case "timeout":
    case "sin_conexion":
      return { tipo: "sin_conexion" };
    case "error_hub":
      return { tipo: "ninguna" };
    case "ok": {
      const { planes } = resultado;
      if (planes.length === 0) return { tipo: "ninguna" };
      const conError = planes.filter((p) => p.error !== undefined).length;
      if (conError === 0) return { tipo: "con_planes", planes };
      return { tipo: conError === planes.length ? "error_compania" : "parcial", planes };
    }
  }
}

// Las compañías a las que se consulta hoy. Solo Mercantil Andina está conectada (ERP-241).
export const COMPANIAS_CONSULTADAS = ["prov_mercantil_andina"] as const;

const NOMBRES_COMPANIA: Record<string, string> = {
  prov_mercantil_andina: "Mercantil Andina",
};

export function nombreCompania(proveedorId: string): string {
  return NOMBRES_COMPANIA[proveedorId] ?? proveedorId;
}

function conPuntos(entero: string): string {
  return entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// "$ 21.480", o con centavos si los tiene: "$ 21.480,50". Sin `Intl` para no depender de los datos de idioma
// de cada entorno (igual que `formatearSumaAsegurada`).
export function formatearPrima(prima: number, moneda: PlanCotizado["moneda"]): string {
  const [entero, centavos] = prima.toFixed(2).split(".");
  const simbolo = moneda === "USD" ? "US$" : "$";
  return `${simbolo} ${conPuntos(entero)}${centavos === "00" ? "" : `,${centavos}`}`;
}

const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

// "dd/mm/aaaa" en UTC, para que la zona horaria del navegador no corra el día. null si no es una fecha.
export function formatearFecha(texto: string): string | null {
  const iso = FECHA_ISO.exec(texto);
  const fecha = iso ? new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))) : new Date(texto);
  if (Number.isNaN(fecha.getTime())) return null;
  // Rechaza fechas que el motor corrió, como "2026-13-45".
  if (iso && (fecha.getUTCMonth() + 1 !== Number(iso[2]) || fecha.getUTCDate() !== Number(iso[3]))) return null;
  const dia = String(fecha.getUTCDate()).padStart(2, "0");
  const mes = String(fecha.getUTCMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}/${fecha.getUTCFullYear()}`;
}

export function formatearVigencia(desde: string, hasta: string): string | null {
  const d = formatearFecha(desde);
  const h = formatearFecha(hasta);
  return d && h ? `Vigencia ${d} al ${h}` : null;
}
