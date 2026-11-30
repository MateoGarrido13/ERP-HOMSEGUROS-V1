import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "../../lib/cn";
import { AlertaIcon } from "./icons";

export type VarianteBanner = "error" | "aviso";

const ESTILOS: Record<VarianteBanner, string> = {
  error: "border-danger-border bg-danger-bg text-danger",
  aviso: "border-line bg-stage text-title",
};

interface NoticeBannerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  variante: VarianteBanner;
  children: ReactNode;
}

// Aviso de error (con ícono de alerta) o informativo. `role`, `tabIndex` y `ref`
// pasan al contenedor: los formularios lo usan para llevar el foco al mensaje.
export function NoticeBanner({ variante, children, className, ...props }: NoticeBannerProps) {
  return (
    <div
      {...props}
      className={cn("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm outline-none", ESTILOS[variante], className)}
    >
      {variante === "error" ? <AlertaIcon aria-hidden="true" className="shrink-0" /> : null}
      <span>{children}</span>
    </div>
  );
}
