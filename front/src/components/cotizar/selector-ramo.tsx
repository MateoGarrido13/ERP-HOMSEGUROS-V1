"use client";

import { useRouter } from "next/navigation";

import { cn } from "../../lib/cn";
import { esRamoHabilitado, RAMOS, type Ramo } from "../../lib/cotizar/ramos";
import { ICONO_RAMO } from "../ui/icons/ramo-icons";
import { StatusBadge } from "../ui/status-badge";
import { useCotizacion } from "./cotizacion-provider";

// Tarjeta común (Figma, «Ramo · …»). Figma deja el ícono como un cuadrado
// provisorio; acá lleva el ícono de cada ramo en ese mismo recuadro.
// Mobile sigue a Figma; en escritorio las tarjetas se agrandan (pedido de Yaco).
const TARJETA = "flex flex-col items-start gap-2 rounded-xl border border-line bg-white p-4 text-left lg:gap-3 lg:p-6";

function Contenido({ ramo }: { ramo: Ramo }) {
  const Icono = ICONO_RAMO[ramo.id];
  return (
    <>
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg lg:size-12 lg:rounded-xl",
          ramo.habilitado ? "bg-brand-subtle text-primary" : "bg-disabled text-disabled-fg",
        )}
      >
        <Icono className="lg:size-6" />
      </span>
      <span className={cn("text-[13px] font-medium leading-[18px] lg:text-base lg:leading-6", ramo.habilitado ? "text-title" : "text-disabled-fg")}>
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
    <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-4 lg:gap-4">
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
