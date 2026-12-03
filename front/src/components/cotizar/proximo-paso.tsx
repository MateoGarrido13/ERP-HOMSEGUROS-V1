"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { BrandButton } from "../ui/brand-button";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

// Pantalla provisoria (CA-23, PA-9: sin frame en Figma): confirma el cliente
// elegido y avisa que la carga del auto viene después. La reemplaza CU-17.
// «Volver» regresa a «Datos del asegurado» sin cliente, sin crear nada.
export function ProximoPaso() {
  const { estado, enviar } = useCotizacion();
  const router = useRouter();
  const cliente = estado.cliente;

  // Sin cliente (acceso directo o recarga) no hay nada que confirmar.
  useEffect(() => {
    if (!cliente) router.replace("/cotizar/asegurado");
  }, [cliente, router]);

  if (!cliente) return null;

  return (
    <div className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      <Encabezado titulo="Cliente elegido" />
      <p className="text-base font-medium leading-6 text-title">{cliente.nombre}</p>
      <p className="text-sm leading-5 text-slate">
        La carga de los datos del auto viene en el próximo paso, que todavía no está disponible.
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
