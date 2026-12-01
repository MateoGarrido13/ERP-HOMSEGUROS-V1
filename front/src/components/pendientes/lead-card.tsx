import { diasTranscurridosLabel, formatFecha } from "../../lib/pendientes/format";
import type { Lead } from "../../lib/pendientes/types";
import { cn } from "../../lib/cn";
import { ChevronIcon } from "../ui/icons";
import { DataCard } from "../ui/data-card";
import { estadoDeOrigenLead, StatusBadge } from "../ui/status-badge";
import { SurfaceCard } from "../ui/surface-card";

interface LeadCardProps {
  lead: Lead;
  // Día de hoy en Buenos Aires (aaaa-mm-dd), calculado en el servidor.
  hoy: string;
  abierta: boolean;
  onToggle: () => void;
}

// Solo lectura (CA-6): el detalle muestra la descripción como texto, sin
// campo editable. Editar, cotizar, reactivar y descartar son otras US.
export function LeadCard({ lead, hoy, abierta, onToggle }: LeadCardProps) {
  const idDetalle = `lead-${lead.id}`;
  const modificacion = `${formatFecha(lead.actualizadoEn)} · ${diasTranscurridosLabel(lead.actualizadoEn, hoy)}`;
  const estado = estadoDeOrigenLead(lead.origen);

  return (
    <SurfaceCard>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={abierta}
        aria-controls={idDetalle}
        className="flex w-full cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0 text-sm font-medium text-title">{lead.clienteNombre}</span>
            <StatusBadge estado={estado}>{lead.origen}</StatusBadge>
          </span>
          <span className="text-sm text-slate">{lead.ramo}</span>
          <span className="text-xs text-hint">Últ. modificación: {modificacion}</span>
        </span>
        <ChevronIcon className={cn("shrink-0 text-hint transition-transform", abierta && "rotate-90")} />
      </button>
      {abierta ? (
        <DataCard
          id={idDetalle}
          className="mt-4"
          filas={[
            { etiqueta: "Origen", valor: <StatusBadge estado={estado}>{lead.origen}</StatusBadge> },
            { etiqueta: "Cliente", valor: lead.clienteNombre },
            { etiqueta: "Ramo", valor: lead.ramo },
            { etiqueta: "Últ. modificación", valor: modificacion },
            { etiqueta: "Descripción", valor: <span className="whitespace-pre-line">{lead.descripcion || "Sin descripción."}</span> },
          ]}
        />
      ) : null}
    </SurfaceCard>
  );
}
