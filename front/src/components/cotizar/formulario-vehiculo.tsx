"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import type { VehiculoDecodificado } from "../../lib/cotizar/decodificador";
import {
  LOCALIDAD_MAXIMA,
  NOMBRE_USO,
  resolverFormularioVehiculo,
  USOS,
  type ErroresVehiculo,
  type UsoVehiculo,
  type ValoresFormularioVehiculo,
} from "../../lib/cotizar/vehiculo";
import { BrandButton } from "../ui/brand-button";
import { claseCampo } from "../ui/field-style";
import { Interruptor } from "../ui/interruptor";
import { StatusBadge } from "../ui/status-badge";
import { TextField } from "../ui/text-field";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

const BOTON = "h-9 text-[13px] lg:w-auto lg:px-4";

export function EncabezadoVehiculo({ ramo }: { ramo?: string }) {
  return (
    <>
      <Encabezado titulo="Cargá el vehículo" />
      <div className="flex items-center gap-2">
        <span className="text-xs leading-4 text-hint">Ramo</span>
        {ramo && <StatusBadge estado="info">{ramo}</StatusBadge>}
      </div>
    </>
  );
}

// «Particular» por defecto, interruptores apagados (CA-13). Con lo decodificado
// se precargan marca, modelo y año; sin eso quedan vacíos y sin error (CA-4).
export function valoresIniciales(decodificado: VehiculoDecodificado | null): ValoresFormularioVehiculo {
  return {
    marca: decodificado?.marca ?? "",
    modelo: decodificado?.modelo ?? "",
    anio: decodificado ? String(decodificado.anio) : "",
    codigoPostal: "",
    localidad: "",
    sumaAsegurada: "",
    uso: "particular",
    gnc: false,
    ceroKm: false,
  };
}

interface VistaProps {
  ramo?: string;
  patente: string;
  valores: ValoresFormularioVehiculo;
  errores: ErroresVehiculo;
  enviando: boolean;
  onCambiar: <K extends keyof ValoresFormularioVehiculo>(campo: K, valor: ValoresFormularioVehiculo[K]) => void;
  onCalcular: (e: FormEvent) => void;
  onEditarPatente: () => void;
  onVolver: () => void;
}

// Vista pura de la etapa 2 (se prueba sin navegador, como las demás).
export function VistaFormularioVehiculo({ ramo, patente, valores, errores, enviando, onCambiar, onCalcular, onEditarPatente, onVolver }: VistaProps) {
  const campo = (
    name: "marca" | "modelo" | "anio" | "codigoPostal" | "localidad" | "sumaAsegurada",
    label: string,
    placeholder: string,
    extra: { inputMode?: "numeric"; maxLength?: number } = {},
  ) => (
    <div className="min-w-0 flex-1">
      <TextField
        name={name}
        label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={valores[name]}
        error={errores[name]}
        disabled={enviando}
        onChange={(e) => onCambiar(name, e.target.value)}
        {...extra}
      />
    </div>
  );

  return (
    <form noValidate onSubmit={onCalcular} className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4">
      <EncabezadoVehiculo ramo={ramo} />
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-title">Patente</span>
        <div className="flex items-center gap-3">
          <span className="text-sm text-title">{patente}</span>
          <button
            type="button"
            onClick={onEditarPatente}
            disabled={enviando}
            className="text-sm font-medium text-primary-deep underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled-fg"
          >
            Cambiar patente
          </button>
        </div>
      </div>
      <div className="flex w-full items-start gap-3">
        {campo("marca", "Marca", "Ej: Fiat")}
        {campo("modelo", "Modelo/línea", "Ej: Cronos 1.3")}
      </div>
      <div className="flex w-full items-start gap-3">
        {campo("anio", "Año", "4 números", { inputMode: "numeric" })}
        {campo("codigoPostal", "Código postal", "4 números", { inputMode: "numeric" })}
      </div>
      <div className="flex w-full items-start gap-3">
        {campo("localidad", "Localidad", "Ej: Tandil", { maxLength: LOCALIDAD_MAXIMA })}
      </div>
      <div className="flex w-full items-start gap-3">
        <label className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm font-medium text-title">Uso</span>
          <select
            name="uso"
            value={valores.uso}
            disabled={enviando}
            onChange={(e) => onCambiar("uso", e.target.value as UsoVehiculo)}
            className={claseCampo(false, "w-full")}
          >
            {USOS.map((u) => (
              <option key={u} value={u}>
                {NOMBRE_USO[u]}
              </option>
            ))}
          </select>
        </label>
        {campo("sumaAsegurada", "Suma asegurada", "Mínimo $100.000", { inputMode: "numeric" })}
      </div>
      <div className="flex items-center gap-4">
        <Interruptor name="gnc" label="GNC" checked={valores.gnc} disabled={enviando} onChange={(e) => onCambiar("gnc", e.target.checked)} />
        <Interruptor name="ceroKm" label="0 km" checked={valores.ceroKm} disabled={enviando} onChange={(e) => onCambiar("ceroKm", e.target.checked)} />
      </div>
      <div className="flex w-full flex-col gap-2 lg:flex-row">
        <BrandButton type="submit" className={BOTON} disabled={enviando}>
          Calcular cotización
        </BrandButton>
        <BrandButton variant="secondary" className={BOTON} onClick={onVolver}>
          Volver
        </BrandButton>
      </div>
    </form>
  );
}

interface FormularioProps {
  ramo?: string;
  patente: string;
  // Los valores viven en el contenedor para sobrevivir a «Cambiar patente».
  valores: ValoresFormularioVehiculo;
  onCambiarValor: VistaProps["onCambiar"];
  onEditarPatente: () => void;
  onVolver: () => void;
  // Solo lo usan las pruebas; en la app es el año de hoy.
  anioActual?: number;
}

// CU-17 pasos 4 a 6. «Calcular cotización» valida todo a la vez, guarda el
// vehículo en la cotización y pasa a la pantalla del resultado, que es la que
// consulta a las compañías (ERP-330). El botón no consulta nada (RN-7).
export function FormularioVehiculo({ ramo, patente, valores, onCambiarValor, onEditarPatente, onVolver, anioActual }: FormularioProps) {
  const { enviar } = useCotizacion();
  const router = useRouter();
  const [errores, setErrores] = useState<ErroresVehiculo>({});
  const [enviando, setEnviando] = useState(false);
  // Un doble toque en «Calcular cotización» no navega dos veces.
  const yaEnviado = useRef(false);

  function calcular(e: FormEvent) {
    e.preventDefault();
    if (yaEnviado.current) return;
    const resultado = resolverFormularioVehiculo(patente, valores, anioActual ?? new Date().getFullYear());
    if (resultado.tipo === "invalido") {
      setErrores(resultado.errores);
      return;
    }
    yaEnviado.current = true;
    setErrores({});
    setEnviando(true);
    enviar({ tipo: "cargarVehiculo", vehiculo: resultado.vehiculo });
    router.push("/cotizar/resultado");
  }

  return (
    <VistaFormularioVehiculo
      ramo={ramo}
      patente={patente}
      valores={valores}
      errores={errores}
      enviando={enviando}
      onCambiar={onCambiarValor}
      onCalcular={calcular}
      onEditarPatente={onEditarPatente}
      onVolver={onVolver}
    />
  );
}
