"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";

import { cerrarSesion } from "../../app/(app)/perfil/logout-action";
import { BrandButton } from "../ui/brand-button";

export function LogoutButton() {
  const [abierto, setAbierto] = useState(false);
  const [pendiente, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement>(null);
  const tituloId = useId();

  useEffect(() => {
    if (!abierto) return;
    const dialogo = dialogRef.current;
    const antes = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const botones = () =>
      [...(dialogo?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];

    // El foco inicial va en Cancelar: la acción segura.
    dialogo?.querySelector<HTMLButtonElement>("[data-foco-inicial]")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pendiente) {
        event.preventDefault();
        setAbierto(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = botones();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      antes?.focus();
    };
  }, [abierto, pendiente]);

  function confirmar() {
    startTransition(() => {
      void cerrarSesion();
    });
  }

  return (
    <>
      <BrandButton variant="dangerGhost" onClick={() => setAbierto(true)} className="lg:w-auto lg:px-6">
        Cerrar sesión
      </BrandButton>
      {abierto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-white p-6 shadow-xl lg:max-w-md"
          >
            <p id={tituloId} className="text-lg font-semibold text-title">
              ¿Querés cerrar la sesión?
            </p>
            <BrandButton variant="danger" disabled={pendiente} onClick={confirmar}>
              Cerrar sesión
            </BrandButton>
            <BrandButton
              variant="secondary"
              data-foco-inicial
              disabled={pendiente}
              onClick={() => setAbierto(false)}
            >
              Cancelar
            </BrandButton>
          </div>
        </div>
      ) : null}
    </>
  );
}
