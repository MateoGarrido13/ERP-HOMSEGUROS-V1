import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

export interface DataCardRow {
  etiqueta: string;
  valor: ReactNode;
}

interface DataCardProps {
  filas: DataCardRow[];
  // Para `aria-controls` cuando la tarjeta es el detalle de otro elemento.
  id?: string;
  className?: string;
}

// Tarjeta de datos del diseño: una fila por dato, con divisores finos entre
// filas. La etiqueta se muestra tal cual se recibe (en minúsculas, sin
// pasarla a mayúsculas); el valor puede ser texto o un enlace.
export function DataCard({ filas, id, className }: DataCardProps) {
  return (
    <dl
      id={id}
      className={cn(
        "w-full divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-white",
        className,
      )}
    >
      {filas.map(({ etiqueta, valor }, indice) => (
        <div key={`${indice}-${etiqueta}`} className="px-4 py-3">
          <dt className="text-xs text-hint">{etiqueta}</dt>
          <dd className="mt-1 text-sm text-title">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
