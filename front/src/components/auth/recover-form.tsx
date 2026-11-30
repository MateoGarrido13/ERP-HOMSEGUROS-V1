"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import {
  pedirRecuperacion,
  type EstadoPedirRecuperacion,
} from "../../app/(publico)/recuperar/actions";
import { BrandButton } from "../ui/brand-button";
import { TextField } from "../ui/text-field";
import { NoticeBanner } from "../ui/notice-banner";

const ESTADO_INICIAL: EstadoPedirRecuperacion = {};

export function RecoverForm() {
  const [estado, action, pending] = useActionState(pedirRecuperacion, ESTADO_INICIAL);
  const [email, setEmail] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (estado.emailError) emailRef.current?.focus();
    else if (estado.formError || estado.aviso) alertRef.current?.focus();
  }, [estado]);

  // Tras el aviso el formulario se oculta (spec 4.2).
  if (estado.aviso) {
    return (
      <div className="flex flex-col gap-4">
        <NoticeBanner variante="aviso" ref={alertRef} role="status" tabIndex={-1}>
          {estado.aviso}
        </NoticeBanner>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      {estado.formError ? (
        <NoticeBanner variante="error" ref={alertRef} role="alert" tabIndex={-1}>
          {estado.formError}
        </NoticeBanner>
      ) : null}
      <TextField
        ref={emailRef}
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        placeholder="nombre@correo.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={estado.emailError}
      />
      <BrandButton type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </BrandButton>
    </form>
  );
}
