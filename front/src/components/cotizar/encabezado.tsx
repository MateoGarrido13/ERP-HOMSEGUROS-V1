import Link from "next/link";
import type { MouseEventHandler } from "react";

interface EncabezadoProps {
  volver?: { href: string; texto: string; onClick?: MouseEventHandler<HTMLAnchorElement> };
  titulo: string;
}

// «‹ Volver» y título de las pantallas del flujo de cotización (Figma, 13/18 y H2).
export function Encabezado({ volver, titulo }: EncabezadoProps) {
  return (
    <>
      {volver && (
        <Link href={volver.href} onClick={volver.onClick} className="text-[13px] font-medium leading-[18px] text-link">
          {volver.texto}
        </Link>
      )}
      <h1 className="font-sans text-xl font-semibold leading-7 tracking-tight text-title lg:text-[26px] lg:leading-[34px]">
        {titulo}
      </h1>
    </>
  );
}
