"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { decodificador as decodificadorPorDefecto } from "../../lib/cotizar";
import {
  procesarPatente,
  type DecodificadorPatente,
  type VehiculoDecodificado,
} from "../../lib/cotizar/decodificador";
import { RAMOS } from "../../lib/cotizar/ramos";
import { BrandButton } from "../ui/brand-button";
import { StatusBadge } from "../ui/status-badge";
import { TextField } from "../ui/text-field";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

const BOTON = "h-9 text-[13px] lg:w-auto lg:px-4";
export const ERROR_PATENTE = "La patente no tiene un formato válido";

export type EtapaVehiculo =
  | { tipo: "patente" }
  | { tipo: "formulario"; patente: string; decodificado: VehiculoDecodificado | null };

interface VistaProps {
  ramo?: string;
  etapa: EtapaVehiculo;
  patente: string;
  error?: string;
  decodificando: boolean;
  onCambiarPatente: (valor: string) => void;
  onContinuar: (e: FormEvent) => void;
  onVolver: () => void;
}

// Vista pura de las dos etapas (se prueba sin navegador, como las demás).
export function VistaCargarVehiculo({ ramo, etapa, patente, error, decodificando, onCambiarPatente, onContinuar, onVolver }: VistaProps) {
  const encabezado = (
    <>
      <Encabezado titulo="Cargá el vehículo" />
      <div className="flex items-center gap-2">
        <span className="text-xs leading-4 text-hint">Ramo</span>
        {ramo && <StatusBadge estado="info">{ramo}</StatusBadge>}
      </div>
    </>
  );

  // La etapa 2 (formulario del vehículo) llega en la próxima rebanada del plan:
  // acá solo queda un marcador que muestra lo decodificado.
  if (etapa.tipo === "formulario") {
    return (
      <div className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
        {encabezado}
        <p className="text-sm font-medium text-title">Patente {etapa.patente}</p>
        <p className="text-sm leading-5 text-slate">
          {etapa.decodificado
            ? `${etapa.decodificado.marca} ${etapa.decodificado.modelo} ${etapa.decodificado.anio}`
            : "No pudimos decodificar el vehículo."}
        </p>
        <p className="text-sm leading-5 text-slate">El formulario del vehículo todavía no está disponible.</p>
        <BrandButton variant="secondary" className={BOTON} onClick={onVolver}>
          Volver
        </BrandButton>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onContinuar} className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      {encabezado}
      <TextField
        name="patente"
        label="Patente"
        placeholder="AAA111 o AA111AA"
        autoComplete="off"
        autoCapitalize="characters"
        value={patente}
        error={error}
        disabled={decodificando}
        onChange={(e) => onCambiarPatente(e.target.value)}
      />
      <div className="flex w-full flex-col gap-2 lg:flex-row">
        <BrandButton type="submit" className={BOTON} disabled={decodificando}>
          Continuar
        </BrandButton>
        <BrandButton variant="secondary" className={BOTON} onClick={onVolver}>
          Volver
        </BrandButton>
      </div>
    </form>
  );
}

// CU-17 pasos 1 a 3.
export function CargarVehiculo({ decodificador = decodificadorPorDefecto }: { decodificador?: DecodificadorPatente }) {
  const { estado, enviar } = useCotizacion();
  const router = useRouter();
  const cliente = estado.cliente;
  const ramo = RAMOS.find((r) => r.id === estado.ramo);

  const [etapa, setEtapa] = useState<EtapaVehiculo>({ tipo: "patente" });
  const [patente, setPatente] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [decodificando, setDecodificando] = useState(false);
  // Un doble toque en «Continuar» no lanza dos decodificaciones, y un pedido
  // en curso no actúa si el PAS ya salió de la pantalla.
  const enCurso = useRef(false);
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Sin cliente (acceso directo o recarga) no hay a quién cargarle el vehículo (CA-1).
  useEffect(() => {
    if (!cliente) router.replace("/cotizar/asegurado");
  }, [cliente, router]);

  if (!cliente) return null;

  async function continuar(e: FormEvent) {
    e.preventDefault();
    if (enCurso.current) return;
    enCurso.current = true;
    setDecodificando(true);
    const resultado = await procesarPatente(decodificador, patente);
    enCurso.current = false;
    if (!montado.current) return;
    setDecodificando(false);
    if (resultado.tipo === "invalida") {
      setError(ERROR_PATENTE);
      return;
    }
    setError(undefined);
    setEtapa({ tipo: "formulario", patente: resultado.patente, decodificado: resultado.decodificado });
  }

  return (
    <VistaCargarVehiculo
      ramo={ramo?.nombre}
      etapa={etapa}
      patente={patente}
      error={error}
      decodificando={decodificando}
      onCambiarPatente={setPatente}
      onContinuar={continuar}
      onVolver={() => {
        enviar({ tipo: "quitarVehiculo" });
        router.push("/cotizar/asegurado");
      }}
    />
  );
}
