"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { TopBar } from "./top-bar";

export interface VolverActivo {
  etiqueta: string;
  onClick: () => void;
}

const VolverContext = createContext<VolverActivo | null>(null);
const SetVolverContext = createContext<(volver: VolverActivo | null) => void>(() => {});

// Deja que una pantalla reemplace el logo de la barra superior por «‹ Volver»
// mientras está en un estado interno (ej. editar el perfil), sin cambiar de ruta.
export function TopBarProvider({ children }: { children: ReactNode }) {
  const [volver, setVolver] = useState<VolverActivo | null>(null);
  return (
    <SetVolverContext.Provider value={setVolver}>
      <VolverContext.Provider value={volver}>{children}</VolverContext.Provider>
    </SetVolverContext.Provider>
  );
}

// Barra superior de mobile del contenedor de la app: logo, o «‹ etiqueta» si una
// pantalla pidió volver.
export function ShellTopBar() {
  const volver = useContext(VolverContext);
  return <TopBar volver={volver ?? undefined} className="lg:hidden" />;
}

export function useVolverActivo() {
  return useContext(VolverContext);
}

// Mientras `volver` no sea null, la barra superior (mobile) y el texto superior
// (escritorio) muestran «‹ etiqueta»; al soltarlo vuelve el logo.
export function useTopBarVolver(volver: VolverActivo | null) {
  const setVolver = useContext(SetVolverContext);
  const ultimo = useRef(volver);
  const activo = volver !== null;
  const etiqueta = volver?.etiqueta ?? "";

  useEffect(() => {
    ultimo.current = volver;
  });

  useEffect(() => {
    if (!activo) return;
    setVolver({ etiqueta, onClick: () => ultimo.current?.onClick() });
    return () => setVolver(null);
  }, [activo, etiqueta, setVolver]);
}
