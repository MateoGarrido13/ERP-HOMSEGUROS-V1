"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { formatearSumaAsegurada, NOMBRE_USO } from "../../lib/cotizar/vehiculo";
import { BrandButton } from "../ui/brand-button";
import { Dato } from "./cliente-preseleccionado";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

// Pantalla provisoria (Figma 171:525, 172:603, 174:2034, 175:2391): confirma el
// cliente y resume el vehículo cargado. La reemplaza la comparación de
// cotizaciones (ERP-104). «Volver» regresa a «Datos del asegurado» sin cliente.
export function ProximoPaso() {
  const { estado, enviar } = useCotizacion();
  const router = useRouter();
  const { cliente, vehiculo } = estado;

  // Sin cliente (acceso directo o recarga) no hay nada que confirmar. Con cliente
  // pero sin vehículo, falta cargarlo.
  useEffect(() => {
    if (!cliente) router.replace("/cotizar/asegurado");
    else if (!vehiculo) router.replace("/cotizar/vehiculo");
  }, [cliente, vehiculo, router]);

  if (!cliente || !vehiculo) return null;

  return (
    <div className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      <Encabezado titulo="Cliente elegido" />
      <p className="text-base font-medium leading-6 text-title">{cliente.nombre}</p>
      <dl className="flex w-full flex-col gap-2 rounded-xl border border-line bg-white p-4">
        <Dato etiqueta="Patente" valor={vehiculo.patente} />
        <Dato etiqueta="Vehículo" valor={`${vehiculo.marca} ${vehiculo.modelo} · ${vehiculo.anio}`} />
        <Dato etiqueta="Código postal" valor={vehiculo.codigoPostal} />
        <Dato etiqueta="Localidad" valor={vehiculo.localidad} />
        <Dato etiqueta="Uso" valor={NOMBRE_USO[vehiculo.uso]} />
        <Dato etiqueta="GNC" valor={vehiculo.gnc ? "Sí" : "No"} />
        <Dato etiqueta="0 km" valor={vehiculo.ceroKm ? "Sí" : "No"} />
        <Dato etiqueta="Suma asegurada" valor={formatearSumaAsegurada(vehiculo.sumaAsegurada)} />
      </dl>
      <p className="text-sm leading-5 text-slate">
        Los datos del vehículo quedaron cargados. La comparación de cotizaciones viene en el próximo paso, que todavía no está disponible.
      </p>
      <BrandButton
        variant="secondary"
        className="h-9 text-[13px] lg:w-auto lg:px-4"
        onClick={() => {
          enviar({ tipo: "quitarCliente" });
          router.push("/cotizar/asegurado");
        }}
      >
        Volver
      </BrandButton>
    </div>
  );
}
