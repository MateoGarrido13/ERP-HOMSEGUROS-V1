import { etiquetaTipoAviso, formatFecha } from "../../lib/pendientes/format";
import type { Aviso } from "../../lib/pendientes/types";
import { cn } from "../../lib/cn";
import { ChevronIcon } from "../ui/icons";
import { DataCard } from "../ui/data-card";
import { estadoDeTipoAviso, StatusBadge } from "../ui/status-badge";
import { SurfaceCard } from "../ui/surface-card";

interface NoticeCardProps {
  aviso: Aviso;
  abierta: boolean;
  onToggle: () => void;
}

// Solo lectura (RN-6, CA-6): el detalle no tiene campos editables ni
// descripción. Las acciones de otras US se montarán debajo del detalle.
export function NoticeCard({ aviso, abierta, onToggle }: NoticeCardProps) {
  const cliente = `${aviso.cliente.apellido}, ${aviso.cliente.nombre}`;
  const idDetalle = `aviso-${aviso.id}`;
  const tipo = etiquetaTipoAviso(aviso.tipo);
  const fecha = formatFecha(aviso.fechaImportancia);
  const estado = estadoDeTipoAviso(aviso.tipo);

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
            <span className="min-w-0 text-sm font-medium text-title">Cliente: {cliente}</span>
            <StatusBadge estado={estado}>{tipo}</StatusBadge>
          </span>
          <span className="text-sm text-slate">N póliza: {aviso.numeroPoliza}</span>
          <span className="text-sm text-slate">{aviso.cobertura}</span>
          <span className="text-xs text-hint">Fecha de importancia: {fecha}</span>
        </span>
        <ChevronIcon className={cn("shrink-0 text-hint transition-transform", abierta && "rotate-90")} />
      </button>
      {abierta ? (
        <DataCard
          id={idDetalle}
          className="mt-4"
          filas={[
            { etiqueta: "Cliente", valor: cliente },
            { etiqueta: "N póliza", valor: aviso.numeroPoliza },
            { etiqueta: "Cobertura", valor: aviso.cobertura },
            { etiqueta: "Tipo", valor: <StatusBadge estado={estado}>{tipo}</StatusBadge> },
            { etiqueta: "Fecha de importancia", valor: fecha },
          ]}
        />
      ) : null}
    </SurfaceCard>
  );
}
