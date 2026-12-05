"use client";

import Link from "next/link";

import { RAMOS } from "../../lib/cotizar/ramos";
import { StatusBadge } from "../ui/status-badge";
import { ClientePreseleccionado } from "./cliente-preseleccionado";
import { useCotizacion } from "./cotizacion-provider";

const OPCION =
  "flex items-center gap-2 rounded-xl border border-line bg-white p-4 text-[13px] font-medium leading-[18px] text-title";

function Opcion({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={OPCION}>
      <span className="min-w-0 flex-1">{children}</span>
      <span aria-hidden="true" className="shrink-0 text-[17px] font-semibold leading-6 tracking-[-0.017px] text-hint">
        ›
      </span>
    </Link>
  );
}

// CU-10 paso 1: "Datos del asegurado". No consulta compañías ni crea nada (CA-4).
export function DatosAsegurado() {
  const { estado, enviar } = useCotizacion();
  const ramo = RAMOS.find((r) => r.id === estado.ramo);

  // Con un cliente ya elegido no se hace la pregunta inicial (CU-10 1b, CA-22).
  if (estado.cliente) return <ClientePreseleccionado cliente={estado.cliente} />;

  return (
    <div className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      {/* Volver al selector de ramos descarta la cotización en curso (CA-5, RN-5). */}
      <Link
        href="/cotizar"
        onClick={() => enviar({ tipo: "descartar" })}
        className="text-[13px] font-medium leading-[18px] text-link"
      >
        ‹ Volver
      </Link>
      <h1 className="font-sans text-xl font-semibold leading-7 tracking-tight text-title lg:text-[26px] lg:leading-[34px]">
        Datos del asegurado
      </h1>
      <div className="flex items-center gap-2">
        <span className="text-xs leading-4 text-hint">Ramo</span>
        {ramo && <StatusBadge estado="info">{ramo.nombre}</StatusBadge>}
      </div>
      <p className="w-full text-base leading-6 text-slate">¿A quién querés asegurar?</p>
      <div className="flex w-full flex-col gap-3">
        <Opcion href="/cotizar/asegurado/nuevo">Nuevo cliente</Opcion>
        <Opcion href="/cotizar/asegurado/existente">Cliente existente</Opcion>
      </div>
    </div>
  );
}
