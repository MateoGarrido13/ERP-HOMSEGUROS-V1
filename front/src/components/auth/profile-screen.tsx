"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";

import { guardarPerfil, type EstadoGuardarPerfil } from "../../app/(app)/perfil/actions";
import {
  iniciales,
  parsearTelefono,
  telefonoLegible,
  type TelefonoPartes,
} from "../../lib/auth/validation";
import { cn } from "../../lib/cn";
import type { Usuario } from "../../lib/auth/types";
import { BrandButton, brandButtonClass } from "../ui/brand-button";
import { DataCard } from "../ui/data-card";
import { ScreenTitle } from "../ui/screen-title";
import { TextField } from "../ui/text-field";
import { useTopBarVolver } from "../layout/top-bar-context";
import { LogoutButton } from "./logout-button";
import { PhoneField } from "./phone-field";
import { NoticeBanner } from "../ui/notice-banner";

const ROLES: Record<Usuario["rol"], string> = {
  pas: "Productor asesor de seguros",
  directivo: "Directivo",
  administrativo: "Administrativo",
};

type DatosPerfil = Pick<
  Usuario,
  "nombrePila" | "apellido" | "telefono" | "rol" | "organizacion" | "matricula"
>;

interface ProfileScreenProps {
  usuario: DatosPerfil;
  // Destino de "Cambiar contraseña": lo crea ERP-6 (/perfil/contrasena). Sin
  // valor, el enlace no se muestra para no apuntar a una ruta inexistente.
  hrefCambiarContrasena?: string;
  // Aviso de éxito tras cambiar la contraseña (ERP-6): `/perfil?aviso=...`.
  contrasenaActualizada?: boolean;
}

export function ProfileScreen({
  usuario,
  hrefCambiarContrasena,
  contrasenaActualizada = false,
}: ProfileScreenProps) {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(usuario.nombrePila);
  const [telefono, setTelefono] = useState<TelefonoPartes>(() => parsearTelefono(usuario.telefono));

  const [estado, action, pendiente] = useActionState(
    async (prev: EstadoGuardarPerfil, formData: FormData) => {
      const resultado = await guardarPerfil(prev, formData);
      if (resultado.ok) setEditando(false);
      return resultado;
    },
    {} as EstadoGuardarPerfil,
  );

  const nombreRef = useRef<HTMLInputElement>(null);
  const prefijoRef = useRef<HTMLSelectElement>(null);
  const alertaRef = useRef<HTMLDivElement>(null);

  // Foco: al entrar en edición, al nombre; tras un error, al primer campo
  // con error (o al aviso general).
  useEffect(() => {
    if (editando) nombreRef.current?.focus();
  }, [editando]);

  useEffect(() => {
    if (estado.nameError) nombreRef.current?.focus();
    else if (estado.phoneError) prefijoRef.current?.focus();
    else if (estado.formError) alertaRef.current?.focus();
  }, [estado]);

  function empezarEdicion() {
    setNombre(usuario.nombrePila);
    setTelefono(parsearTelefono(usuario.telefono));
    setEditando(true);
  }

  // Cancelar no llama al servidor: se descarta lo escrito (RN-4).
  function cancelar() {
    setNombre(usuario.nombrePila);
    setTelefono(parsearTelefono(usuario.telefono));
    setEditando(false);
  }

  // «‹ Perfil» de la barra superior cancela la edición, salvo mientras se guarda
  // (igual que el botón Cancelar del formulario, que se deshabilita).
  useTopBarVolver(editando ? { etiqueta: "Perfil", onClick: () => (pendiente ? undefined : cancelar()) } : null);

  const filasFijas = [
    { etiqueta: "Rol", valor: ROLES[usuario.rol] },
    // SUP-1: sin matrícula (directivo, administrativo) se omite la fila.
    ...(usuario.matricula ? [{ etiqueta: "Matrícula", valor: usuario.matricula }] : []),
    { etiqueta: "Organización", valor: usuario.organizacion },
  ];


  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-col gap-6 lg:max-w-xl">
        {contrasenaActualizada ? (
          <NoticeBanner variante="aviso" role="status">
            Contraseña actualizada.
          </NoticeBanner>
        ) : null}
        <ScreenTitle>{editando ? "Editar perfil" : "Perfil"}</ScreenTitle>
        {editando ? (
          <form action={action} noValidate className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-4">
            {estado.formError ? (
              <NoticeBanner variante="error" ref={alertaRef} role="alert" tabIndex={-1} className="lg:col-span-2">
                {estado.formError}
              </NoticeBanner>
            ) : null}
            <TextField
              ref={nombreRef}
              label="Nombre"
              name="nombre"
              autoComplete="given-name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              error={estado.nameError}
            />
            <PhoneField
              ref={prefijoRef}
              value={telefono}
              onChange={setTelefono}
              error={estado.phoneError}
            />
            {/* Datos que asigna la organización: se muestran deshabilitados y sin `name`,
                así no viajan en el envío. */}
            {filasFijas.map((fila) => (
              <TextField key={fila.etiqueta} label={fila.etiqueta} value={fila.valor} disabled />
            ))}
            <p className="text-xs text-hint lg:col-span-2">
              Rol, matrícula y organización los asigna tu organización.
            </p>
            <div className="flex flex-col gap-4 lg:col-span-2 lg:flex-row lg:gap-3">
              <BrandButton type="submit" disabled={pendiente} className="lg:w-auto lg:px-6">
                {pendiente ? "Guardando…" : "Guardar"}
              </BrandButton>
              <BrandButton
                type="button"
                variant="secondary"
                disabled={pendiente}
                onClick={cancelar}
                className="lg:w-auto lg:px-6"
              >
                Cancelar
              </BrandButton>
            </div>
          </form>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="flex size-18 shrink-0 items-center justify-center self-center rounded-full bg-brand-subtle text-lg font-semibold text-primary-deep lg:self-start"
            >
              {iniciales(usuario.nombrePila, usuario.apellido)}
            </div>
            <DataCard
              filas={[
                { etiqueta: "Nombre", valor: `${usuario.nombrePila} ${usuario.apellido}` },
                ...filasFijas,
                { etiqueta: "Teléfono", valor: telefonoLegible(usuario.telefono) },
              ]}
            />
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-3">
              <BrandButton type="button" onClick={empezarEdicion} className="lg:w-auto lg:px-6">
                Editar
              </BrandButton>
              {hrefCambiarContrasena ? (
                <Link
                  href={hrefCambiarContrasena}
                  className={cn(brandButtonClass({ variant: "secondary" }), "lg:w-auto lg:px-6")}
                >
                  Cambiar contraseña
                </Link>
              ) : null}
              <LogoutButton />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
