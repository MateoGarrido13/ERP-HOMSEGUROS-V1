"use client";

import { useRouter } from "next/navigation";

import { cn } from "../../lib/cn";
import { esRamoHabilitado, RAMOS, type Ramo } from "../../lib/cotizar/ramos";
import { StatusBadge } from "../ui/status-badge";
import { useCotizacion } from "./cotizacion-provider";

// Tarjeta común (Figma, «Ramo · …»). El ícono de Figma es un cuadrado
// provisorio (placeholder), no un ícono real.
const TARJETA = "flex flex-col items-start gap-2 rounded-xl border border-line bg-white p-4 text-left";

function Contenido({ ramo }: { ramo: Ramo }) {
  return (
    <>
      <span aria-hidden="true" className={cn("size-8 rounded-lg", ramo.habilitado ? "bg-brand-subtle" : "bg-disabled")} />
      <span className={cn("text-[13px] font-medium leading-[18px]", ramo.habilitado ? "text-title" : "text-disabled-fg")}>
        {ramo.nombre}
      </span>
      {!ramo.habilitado && <StatusBadge estado="neutral">Próximamente</StatusBadge>}
    </>
  );
}

// "Elegí la cobertura": elegir un ramo habilitado empieza una cotización de
// cero y sigue a "Datos del asegurado"; los no habilitados no hacen nada (CA-3).
export function SelectorRamo() {
  const { enviar } = useCotizacion();
  const router = useRouter();

  return (
    <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-4 lg:gap-y-4">
      {RAMOS.map((ramo) =>
        esRamoHabilitado(ramo) ? (
          <button
            key={ramo.id}
            type="button"
            onClick={() => {
              enviar({ tipo: "elegirRamo", ramo: ramo.id });
              router.push("/cotizar/asegurado");
            }}
            className={cn(TARJETA, "cursor-pointer")}
          >
            <Contenido ramo={ramo} />
          </button>
        ) : (
          <div key={ramo.id} aria-disabled="true" className={cn(TARJETA, "opacity-75")}>
            <Contenido ramo={ramo} />
          </div>
        ),
      )}
    </div>
  );
}
