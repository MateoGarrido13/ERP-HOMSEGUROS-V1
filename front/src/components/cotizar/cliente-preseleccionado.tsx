"use client";

import { useRouter } from "next/navigation";

import { cn } from "../../lib/cn";
import type { ClienteCotizacion } from "../../lib/cotizar/estado";
import { BrandButton } from "../ui/brand-button";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

const BOTON = "h-9 text-[13px] lg:w-auto lg:px-4";

export function Dato({ etiqueta, valor }: { etiqueta: string; valor?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs leading-4 text-slate">{etiqueta}</dt>
      <dd className={cn("text-sm leading-5", valor ? "text-title" : "text-slate")}>{valor || "No cargado"}</dd>
    </div>
  );
}

// Un cliente ya elegido de antemano (ficha, recotización, lead: CU-10 1b) se
// muestra sin la pregunta inicial. Figma 123:842 / 123:1532; con datos
// faltantes, 148:1480 / 149:1255 ("No cargado").
export function ClientePreseleccionado({ cliente }: { cliente: ClienteCotizacion }) {
  const { enviar } = useCotizacion();
  const router = useRouter();

  return (
    <div className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      {/* «Volver» descarta la cotización, igual que la pregunta inicial (CA-5). */}
      <Encabezado volver={{ href: "/cotizar", texto: "‹ Volver", onClick: () => enviar({ tipo: "descartar" }) }} titulo="Datos del asegurado" />
      <dl className="flex w-full flex-col gap-2 rounded-xl border border-line bg-white p-4">
        <Dato etiqueta="Nombre y apellido" valor={cliente.nombre} />
        <Dato etiqueta="Documento" valor={`${cliente.tipoDocumento} ${cliente.numeroDocumento}`} />
        <Dato etiqueta="Email" valor={cliente.email} />
        <Dato etiqueta="Teléfono" valor={cliente.telefono} />
      </dl>
      <div className="flex w-full flex-col gap-2 lg:flex-row lg:gap-2">
        <BrandButton className={BOTON} onClick={() => router.push("/cotizar/vehiculo")}>
          Confirmar cliente
        </BrandButton>
        <BrandButton variant="secondary" className={BOTON} onClick={() => enviar({ tipo: "quitarCliente" })}>
          Elegir otro cliente
        </BrandButton>
      </div>
    </div>
  );
}
