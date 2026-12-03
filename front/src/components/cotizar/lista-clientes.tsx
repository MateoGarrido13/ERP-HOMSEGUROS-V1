"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "../../lib/cn";
import { descripcionCliente, type ClienteResumen, type ClientesRepo } from "../../lib/cotizar/clientes";
import { clientesRepo } from "../../lib/cotizar";
import { BrandButton, brandButtonClass } from "../ui/brand-button";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

export type CargaClientes = { tipo: "cargando" } | { tipo: "error" } | { tipo: "listo"; clientes: ClienteResumen[] };

const ENLACE = "text-[13px] font-medium leading-[18px] text-link";
const PANEL = "flex w-full flex-col items-center gap-3 rounded-xl bg-stage p-4 text-center text-sm leading-5 text-slate";
const BOTON_CHICO = "h-9 w-auto px-4 text-[13px]";

function Panel({ children }: { children: ReactNode }) {
  return <div className={PANEL}>{children}</div>;
}

interface VistaProps {
  carga: CargaClientes;
  onElegir: (id: string) => void;
  onReintentar: () => void;
}

// Presentación de «Elegí el cliente»: lista, vacío, cargando y error de carga
// (Figma 123:621, 123:674, 148:1456 y 148:1468; escritorio 123:1295, 123:1352,
// 149:1165 y 149:1210). Sin buscador (SUP-6).
export function VistaListaClientes({ carga, onElegir, onReintentar }: VistaProps) {
  return (
    <div className="flex flex-col items-start gap-3 lg:max-w-[880px] lg:gap-4">
      <Encabezado volver={{ href: "/cotizar/asegurado", texto: "‹ Datos del asegurado" }} titulo="Elegí el cliente" />
      {carga.tipo === "cargando" && (
        <Panel>
          <p role="status">Cargando clientes…</p>
        </Panel>
      )}
      {carga.tipo === "error" && (
        <Panel>
          <p role="alert">No pudimos cargar tus clientes. Probá de nuevo.</p>
          <BrandButton onClick={onReintentar} className={BOTON_CHICO}>
            Reintentar
          </BrandButton>
        </Panel>
      )}
      {carga.tipo === "listo" && carga.clientes.length === 0 && (
        <Panel>
          <p>No tenés clientes para elegir.</p>
          <Link href="/cotizar/asegurado/nuevo" className={cn(brandButtonClass(), BOTON_CHICO, "w-auto")}>
            Nuevo cliente
          </Link>
        </Panel>
      )}
      {carga.tipo === "listo" && carga.clientes.length > 0 && (
        <>
          <ul className="flex w-full flex-col gap-3 lg:gap-4">
            {carga.clientes.map((cliente) => {
              const descripcion = descripcionCliente(cliente);
              return (
                <li key={cliente.id}>
                  <button
                    type="button"
                    onClick={() => onElegir(cliente.id)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-line bg-white p-4 text-left"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[13px] font-medium leading-[18px] text-title">{cliente.nombre}</span>
                      {descripcion && <span className="text-xs leading-4 text-slate">{descripcion}</span>}
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-[17px] font-semibold leading-6 tracking-[-0.017px] text-slate">
                      ›
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Link href="/cotizar/asegurado/nuevo" className={ENLACE}>
            Cambiar a cliente nuevo
          </Link>
        </>
      )}
    </div>
  );
}

// «Cliente existente» (CU-10 2.1 a 2.4): lee los clientes del PAS y, al elegir
// uno, carga sus datos en la cotización sin modificarlo (CA-14, RN-10) y sigue
// al próximo paso. Si falla la lista o el detalle se informa y se puede reintentar.
export function ListaClientes({ repo = clientesRepo }: { repo?: ClientesRepo }) {
  const { enviar } = useCotizacion();
  const router = useRouter();
  const [carga, setCarga] = useState<CargaClientes>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);
  const eligiendo = useRef(false);

  useEffect(() => {
    let vigente = true;
    repo.listarClientesDelProductor().then(
      (clientes) => vigente && setCarga({ tipo: "listo", clientes }),
      () => vigente && setCarga({ tipo: "error" }),
    );
    return () => {
      vigente = false;
    };
  }, [repo, intento]);

  function reintentar() {
    setCarga({ tipo: "cargando" });
    setIntento((n) => n + 1);
  }

  async function elegir(id: string) {
    if (eligiendo.current) return;
    eligiendo.current = true;
    try {
      const cliente = await repo.obtenerCliente(id);
      if (!cliente) throw new Error("cliente inexistente");
      enviar({ tipo: "elegirCliente", cliente });
      router.push("/cotizar/proximo-paso");
    } catch {
      eligiendo.current = false;
      setCarga({ tipo: "error" });
    }
  }

  return <VistaListaClientes carga={carga} onElegir={elegir} onReintentar={reintentar} />;
}
