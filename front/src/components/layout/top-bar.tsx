import Image from "next/image";
import Link from "next/link";

import { VolverIcon } from "../ui/icons";

interface TopBarProps {
  // Con `volver` la barra muestra «‹ etiqueta» en vez del logo.
  volver?: { etiqueta: string; href?: string; onClick?: () => void };
  // Clases extra, por ejemplo `lg:hidden` donde el escritorio no la muestra.
  className?: string;
}

// Barra superior de mobile (Figma): `h-14` con el logo o con el enlace de vuelta.
export function TopBar({ volver, className = "" }: TopBarProps) {
  return (
    <header className={`sticky top-0 z-30 flex h-14 shrink-0 items-center border-b border-line-subtle bg-white px-4 ${className}`}>
      {volver ? (
        volver.href ? (
          <Link href={volver.href} className="flex items-center gap-1 text-sm text-title">
            <VolverIcon />
            {volver.etiqueta}
          </Link>
        ) : (
          <button type="button" onClick={volver.onClick} className="flex cursor-pointer items-center gap-1 text-sm text-title">
            <VolverIcon />
            {volver.etiqueta}
          </button>
        )
      ) : (
        <Image src="/hom-logo.png" alt="HOM, Profesionales en Seguros" width={216} height={73} className="h-9 w-auto" priority />
      )}
    </header>
  );
}
