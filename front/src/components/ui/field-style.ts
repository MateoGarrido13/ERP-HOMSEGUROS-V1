import { cn } from "../../lib/cn";

// Estilo común de los controles de formulario (campo de texto y campo de
// teléfono), con los estados del Figma: hover, foco con halo y deshabilitado.
const CLASE_CAMPO =
  "h-10 rounded-md border border-field bg-white px-3 text-sm text-title outline-none placeholder:text-hint hover:border-hint focus:border-focus focus:ring-4 focus:ring-focus/35 disabled:hover:border-field disabled:bg-disabled disabled:text-disabled-fg disabled:placeholder:text-disabled-fg";

const CLASE_ERROR =
  "border-danger-strong hover:border-danger-strong focus:border-danger-strong focus:ring-danger-strong/35";

export function claseCampo(conError: boolean, ...extra: Parameters<typeof cn>) {
  return cn(CLASE_CAMPO, conError && CLASE_ERROR, ...extra);
}
