"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { clientesRepo } from "../../lib/cotizar";
import { normalizarDocumento, type ClienteResumen, type ClientesRepo } from "../../lib/cotizar/clientes";
import { enviarClienteNuevo } from "../../lib/cotizar/nuevo-cliente";
import { RAMOS } from "../../lib/cotizar/ramos";
import {
  cambiarTipoDocumento,
  esTipoDocumento,
  FORMULARIO_VACIO,
  TIPOS_DOCUMENTO,
  validarFormularioCliente,
  type CampoCliente,
  type DatosFormularioCliente,
  type ErroresCliente,
} from "../../lib/cotizar/validaciones";
import { BrandButton } from "../ui/brand-button";
import { claseCampo } from "../ui/field-style";
import { NoticeBanner } from "../ui/notice-banner";
import { StatusBadge } from "../ui/status-badge";
import { TextField } from "../ui/text-field";
import { AvisoDocumento } from "./aviso-documento";
import { useCotizacion } from "./cotizacion-provider";
import { Encabezado } from "./encabezado";

export type FaseFormulario =
  | { tipo: "editando" }
  | { tipo: "enviando" }
  | { tipo: "duplicado"; cliente: ClienteResumen }
  | { tipo: "falla" }
  | { tipo: "sinConexion" };

const BOTON = "h-9 text-[13px] lg:w-auto lg:px-4";
const MENSAJES_AVISO = {
  falla: "No pudimos verificar el documento. Probá de nuevo.",
  sinConexion: "Sin conexión. Revisá tu internet y probá de nuevo.",
} as const;

interface VistaProps {
  datos: DatosFormularioCliente;
  errores: ErroresCliente;
  fase: FaseFormulario;
  ramo?: string;
  asociando?: boolean;
  onCambiar: (campo: CampoCliente, valor: string) => void;
  onEnviar: () => void;
  onUsarExistente: () => void;
  onCorregirDocumento: () => void;
  onVolver: () => void;
}

// Presentación de «Nuevo cliente» (Figma 123:457, 123:542, 123:715, 123:897,
// 148:1504, 148:1560, 148:1618, 148:1676, 155:724 y 155:777; escritorio con los
// ids de la sección 3.1 del plan). El campo con foco usa el estilo del sistema.
export function VistaFormularioCliente({ datos, errores, fase, ramo, asociando, onCambiar, onEnviar, onUsarExistente, onCorregirDocumento, onVolver }: VistaProps) {
  const cuit = datos.tipoDocumento === "CUIT";
  const duplicado = fase.tipo === "duplicado";
  const enviando = fase.tipo === "enviando";
  const reintento = fase.tipo === "falla" || fase.tipo === "sinConexion";
  const cambia = (campo: CampoCliente) => (e: ChangeEvent<HTMLInputElement>) => onCambiar(campo, e.target.value);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onEnviar();
      }}
      className="flex flex-col items-start gap-3 lg:max-w-[560px] lg:gap-4"
    >
      <Encabezado volver={{ href: "/cotizar/asegurado", texto: "‹ Volver" }} titulo="Nuevo cliente" />
      <div className="flex items-center gap-2">
        <span className="text-xs leading-4 text-hint">Ramo</span>
        {ramo && <StatusBadge estado="info">{ramo}</StatusBadge>}
      </div>

      <div className="flex w-full items-start gap-3">
        <label className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm font-medium text-title">Tipo de documento</span>
          <select
            name="tipoDocumento"
            value={datos.tipoDocumento}
            disabled={enviando}
            aria-invalid={errores.tipoDocumento ? true : undefined}
            aria-describedby={errores.tipoDocumento ? "tipoDocumento-error" : undefined}
            onChange={(e) => onCambiar("tipoDocumento", e.target.value)}
            className={claseCampo(Boolean(errores.tipoDocumento), "w-full")}
          >
            <option value="" disabled hidden />
            {TIPOS_DOCUMENTO.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {errores.tipoDocumento && (
            <span id="tipoDocumento-error" className="text-xs text-danger">
              {errores.tipoDocumento}
            </span>
          )}
        </label>
        <div className="min-w-0 flex-1">
          <TextField
            name="numeroDocumento"
            label="Número de documento"
            inputMode="numeric"
            placeholder={cuit ? "11 números" : datos.tipoDocumento ? "7 u 8 números" : "Número"}
            value={datos.numeroDocumento}
            error={errores.numeroDocumento}
            disabled={enviando}
            onChange={cambia("numeroDocumento")}
          />
        </div>
      </div>

      {duplicado ? (
        <AvisoDocumento
          cliente={fase.cliente}
          documento={`${datos.tipoDocumento} ${normalizarDocumento(datos.tipoDocumento, datos.numeroDocumento)}`}
          ocupado={asociando}
          onUsar={onUsarExistente}
          onCorregir={onCorregirDocumento}
        />
      ) : (
        <>
          {datos.tipoDocumento &&
            (cuit ? (
              <TextField name="razonSocial" label="Razón social" placeholder="Razón social" value={datos.razonSocial} error={errores.razonSocial} disabled={enviando} onChange={cambia("razonSocial")} />
            ) : (
              <div className="flex w-full items-start gap-3">
                <TextField name="nombre" label="Nombre" value={datos.nombre} error={errores.nombre} disabled={enviando} onChange={cambia("nombre")} />
                <TextField name="apellido" label="Apellido" value={datos.apellido} error={errores.apellido} disabled={enviando} onChange={cambia("apellido")} />
              </div>
            ))}
          <TextField name="email" type="email" label="Email" placeholder="nombre@correo.com" value={datos.email} error={errores.email} disabled={enviando} onChange={cambia("email")} />
          <TextField name="telefono" type="tel" label="Teléfono" placeholder="Mínimo 8 números" value={datos.telefono} error={errores.telefono} disabled={enviando} onChange={cambia("telefono")} />
          <TextField name="comentarios" label="Comentarios" placeholder="Opcional" value={datos.comentarios} disabled={enviando} onChange={cambia("comentarios")} />
          {(fase.tipo === "falla" || fase.tipo === "sinConexion") && (
            <NoticeBanner variante="error" role="alert" className="w-full">
              {MENSAJES_AVISO[fase.tipo]}
            </NoticeBanner>
          )}
          <div className="flex w-full flex-col gap-2 lg:flex-row">
            <BrandButton type="submit" className={BOTON} disabled={enviando}>
              {enviando ? "Verificando…" : reintento ? "Reintentar" : "Cotizar ahora"}
            </BrandButton>
            <BrandButton variant="secondary" className={BOTON} disabled={enviando} onClick={onVolver}>
              Volver
            </BrandButton>
          </div>
        </>
      )}
    </form>
  );
}

export function FormularioCliente({ repo = clientesRepo }: { repo?: ClientesRepo }) {
  const { estado, enviar } = useCotizacion();
  const router = useRouter();
  const [datos, setDatos] = useState<DatosFormularioCliente>(FORMULARIO_VACIO);
  const [intentado, setIntentado] = useState(false);
  const [fase, setFase] = useState<FaseFormulario>({ tipo: "editando" });
  const [asociando, setAsociando] = useState(false);
  const enCurso = useRef(false);
  // Cada pedido en vuelo recuerda la vigencia con la que arrancó; salir de la
  // pantalla, corregir o editar la invalida y su resultado se ignora.
  const vigencia = useRef(0);
  useEffect(() => () => void vigencia.current++, []);
  const errores = intentado ? validarFormularioCliente(datos) : {};
  const ramo = RAMOS.find((r) => r.id === estado.ramo)?.nombre;

  function invalidarPedido() {
    vigencia.current++;
    enCurso.current = false;
    setAsociando(false);
  }

  function cambiar(campo: CampoCliente, valor: string) {
    setDatos((d) =>
      campo === "tipoDocumento" ? cambiarTipoDocumento(d, esTipoDocumento(valor) ? valor : "") : { ...d, [campo]: valor },
    );
    // Cambiar algo después de un aviso lo cierra: hay que volver a verificar.
    if (fase.tipo !== "enviando") {
      invalidarPedido();
      setFase({ tipo: "editando" });
    }
  }

  async function enviarFormulario() {
    if (enCurso.current) return;
    enCurso.current = true;
    const mia = vigencia.current;
    setIntentado(true);
    setFase({ tipo: "enviando" });
    const r = await enviarClienteNuevo(datos, repo);
    if (mia !== vigencia.current) return;
    if (r.tipo === "listo") {
      // El candado sigue puesto hasta salir de la pantalla: un segundo envío no asocia dos veces.
      enviar({ tipo: "elegirCliente", cliente: r.cliente });
      router.push("/cotizar/proximo-paso");
      return;
    }
    enCurso.current = false;
    setFase(r.tipo === "invalido" ? { tipo: "editando" } : r);
  }

  async function usarExistente() {
    if (fase.tipo !== "duplicado" || enCurso.current) return;
    enCurso.current = true;
    const mia = vigencia.current;
    setAsociando(true);
    try {
      // Se asocia el cliente existente y se descartan los datos tipeados (SUP-7).
      const cliente = await repo.obtenerCliente(fase.cliente.id);
      if (!cliente) throw new Error("cliente inexistente");
      if (mia !== vigencia.current) return;
      enviar({ tipo: "elegirCliente", cliente });
      router.push("/cotizar/proximo-paso");
    } catch {
      if (mia !== vigencia.current) return;
      invalidarPedido();
      setFase({ tipo: "falla" });
    }
  }

  return (
    <VistaFormularioCliente
      datos={datos}
      errores={errores}
      fase={fase}
      ramo={ramo}
      asociando={asociando}
      onCambiar={cambiar}
      onEnviar={enviarFormulario}
      onUsarExistente={usarExistente}
      onCorregirDocumento={() => {
        invalidarPedido();
        setFase({ tipo: "editando" });
      }}
      // «Volver» descarta lo escrito (CA-10): el estado vive en este componente.
      onVolver={() => router.push("/cotizar/asegurado")}
    />
  );
}
