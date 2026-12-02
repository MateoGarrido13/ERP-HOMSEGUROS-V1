"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "../../lib/cn";
import { useVolverActivo } from "./top-bar-context";
import { CotizarIcon, PendientesIcon, PerfilIcon, RedIcon, VolverIcon } from "../ui/icons";

// El ícono viaja como clave porque AppShell (servidor) no puede pasar
// componentes a este componente de cliente.
const ICONOS = { cotizar: CotizarIcon, pendientes: PendientesIcon, perfil: PerfilIcon, red: RedIcon };

export interface MenuItem {
  href: string;
  label: string;
  // Texto superior de la sección en escritorio ("Mi perfil", "Pendientes").
  seccion: string;
  icono: keyof typeof ICONOS;
  // Las pantallas que cuelgan de la sección traen su propio «‹ Volver»
  // (ej. el flujo de Cotizar): en escritorio la barra sigue mostrando solo la sección.
  sinVolver?: boolean;
}

interface AppNavProps {
  items: MenuItem[];
  // "inferior": barra de mobile. "lateral": menú de escritorio.
  variante: "inferior" | "lateral";
}

// Un ítem está activo en su ruta y en las que cuelgan de ella
// (ej. /perfil/contrasena sigue marcando Perfil).
function estaActivo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNav({ items, variante }: AppNavProps) {
  const pathname = usePathname();
  const lateral = variante === "lateral";

  return (
    <nav
      aria-label="Navegación principal"
      className={
        lateral
          ? "flex flex-col gap-1"
          : "fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-line-subtle bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      }
    >
      {items.map(({ href, label, icono }) => {
        const Icono = ICONOS[icono];
        const activo = estaActivo(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={cn(
              lateral
                ? "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
                : "flex flex-1 flex-col items-center justify-center gap-1 text-xs",
              activo
                ? cn("font-medium text-primary", lateral && "bg-brand-subtle")
                : cn("text-hint", lateral && "hover:bg-brand-subtle/60"),
            )}
          >
            <Icono className={lateral ? "size-5" : "size-6"} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// Texto superior de escritorio: nombre de la sección o «‹ Sección» en las
// pantallas que cuelgan de ella (ej. /perfil/contrasena → «‹ Perfil»).
export function SeccionActual({ items }: { items: MenuItem[] }) {
  const pathname = usePathname();
  const volver = useVolverActivo();
  const item = items.find((i) => estaActivo(pathname, i.href));
  if (!item) return null;

  return (
    <div className="hidden px-8 pt-6 text-sm text-hint lg:block">
      {volver ? (
        <button type="button" onClick={volver.onClick} className="inline-flex cursor-pointer items-center gap-1 text-title">
          <VolverIcon />
          {volver.etiqueta}
        </button>
      ) : pathname === item.href || item.sinVolver ? (
        item.seccion
      ) : (
        <Link href={item.href} className="inline-flex items-center gap-1 text-title">
          <VolverIcon />
          {item.label}
        </Link>
      )}
    </div>
  );
}
