"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from "react";

import {
  estadoInicial,
  reducirCotizacion,
  rutaDeRedireccion,
  type AccionCotizacion,
  type EstadoCotizacion,
} from "../../lib/cotizar/estado";

interface CotizacionContexto {
  estado: EstadoCotizacion;
  enviar: Dispatch<AccionCotizacion>;
}

const Contexto = createContext<CotizacionContexto | null>(null);

// Guarda la cotización en curso en memoria (SUP-3). Sin ramo elegido, las
// pantallas de `/cotizar/...` no se muestran y se vuelve a `/cotizar` (CA-19).
// `inicial` solo lo usan las pruebas; en la app la cotización arranca vacía.
export function CotizacionProvider({ children, inicial = estadoInicial }: { children: ReactNode; inicial?: EstadoCotizacion }) {
  const [estado, enviar] = useReducer(reducirCotizacion, inicial);
  const pathname = usePathname();
  const router = useRouter();
  const destino = rutaDeRedireccion(pathname, estado.ramo);

  useEffect(() => {
    if (destino) router.replace(destino);
  }, [destino, router]);

  const valor = useMemo(() => ({ estado, enviar }), [estado]);

  return <Contexto.Provider value={valor}>{destino ? null : children}</Contexto.Provider>;
}

export function useCotizacion(): CotizacionContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useCotizacion se usa dentro de CotizacionProvider");
  return contexto;
}
