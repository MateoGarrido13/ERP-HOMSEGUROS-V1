"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import {
  cambiarContrasena,
  type EstadoCambiarContrasena,
} from "../../app/(app)/perfil/contrasena/actions";
import { PASSWORD_POLICY_HINT } from "../../lib/auth/validation";
import { useTopBarVolver } from "../layout/top-bar-context";
import { BrandButton } from "../ui/brand-button";
import { TextField } from "../ui/text-field";
import { NoticeBanner } from "../ui/notice-banner";

const ESTADO_INICIAL: EstadoCambiarContrasena = {};

export function ChangePasswordForm() {
  const [estado, action, pending] = useActionState(cambiarContrasena, ESTADO_INICIAL);
  const actualRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // La vuelta al perfil es «‹ Perfil» arriba (barra superior en mobile, texto de
  // sección en escritorio); no hay un botón aparte que la repita.
  useTopBarVolver({ etiqueta: "Perfil", onClick: () => router.push("/perfil") });

  useEffect(() => {
    if (estado.currentError) actualRef.current?.focus();
    else if (estado.passwordError) passwordRef.current?.focus();
    else if (estado.confirmError) confirmRef.current?.focus();
    else if (estado.formError) alertRef.current?.focus();
  }, [estado]);

  return (
    <form action={action} className="flex flex-col gap-4">
      {estado.formError ? (
        <NoticeBanner variante="error" ref={alertRef} role="alert" tabIndex={-1}>
          {estado.formError}
        </NoticeBanner>
      ) : null}
      <TextField
        ref={actualRef}
        label="Contraseña actual"
        name="actual"
        type="password"
        autoComplete="current-password"
        error={estado.currentError}
      />
      <TextField
        ref={passwordRef}
        label="Contraseña nueva"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={PASSWORD_POLICY_HINT}
        error={estado.passwordError}
      />
      <TextField
        ref={confirmRef}
        label="Confirmación"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={estado.confirmError}
      />
      <BrandButton type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </BrandButton>
    </form>
  );
}
