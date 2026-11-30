import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

export type EstadoBadge = "danger" | "warning" | "info" | "success" | "neutral";

const ESTILOS: Record<EstadoBadge, { badge: string; punto: string }> = {
  danger: { badge: "border-danger-border bg-danger-bg text-danger", punto: "bg-danger-strong" },
  warning: { badge: "border-warning-border bg-warning-bg text-warning-fg", punto: "bg-warning-dot" },
  info: { badge: "border-info-border bg-info-bg text-info-fg", punto: "bg-info-dot" },
  success: { badge: "border-success-border bg-success-bg text-success-fg", punto: "bg-success-dot" },
  neutral: { badge: "border-neutral-border bg-neutral-bg text-neutral-fg", punto: "bg-neutral-dot" },
};

// Color por tipo de aviso (PA-9). Un tipo sin estado definido es neutral.
const ESTADO_POR_TIPO: Record<string, EstadoBadge> = {
  "pago-rechazado": "danger",
  cumpleanos: "info",
  "cotizacion-enviada": "warning",
  "enviar-poliza": "info",
};

// Color por origen de lead (PA-9). Cualquier otro origen es neutral.
const ESTADO_POR_ORIGEN: Record<string, EstadoBadge> = {
  "Póliza eliminada": "neutral",
  "Cotización rechazada": "danger",
};

export function estadoDeTipoAviso(tipo: string): EstadoBadge {
  return Object.hasOwn(ESTADO_POR_TIPO, tipo) ? ESTADO_POR_TIPO[tipo] : "neutral";
}

export function estadoDeOrigenLead(origen: string): EstadoBadge {
  return Object.hasOwn(ESTADO_POR_ORIGEN, origen) ? ESTADO_POR_ORIGEN[origen] : "neutral";
}

interface StatusBadgeProps {
  estado: EstadoBadge;
  children: ReactNode;
  className?: string;
}

export function StatusBadge({ estado, children, className }: StatusBadgeProps) {
  const { badge, punto } = ESTILOS[estado];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        badge,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", punto)} />
      {children}
    </span>
  );
}
