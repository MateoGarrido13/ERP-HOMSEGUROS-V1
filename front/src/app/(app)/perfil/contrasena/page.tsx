import Link from "next/link";

import { ChangePasswordForm } from "../../../../components/auth/change-password-form";
import { brandButtonClass } from "../../../../components/ui/brand-button";
import { ScreenTitle } from "../../../../components/ui/screen-title";

// El layout de (app) ya exige sesión (verifySession); la acción lo vuelve a exigir.
export default function CambiarContrasenaPage() {
  return (
    <main className="flex flex-col gap-6 p-6 lg:max-w-md lg:p-8">
      <ScreenTitle>Cambiar contraseña</ScreenTitle>
      <ChangePasswordForm />
      <Link href="/perfil" className={brandButtonClass({ variant: "ghost" })}>
        Volver al perfil
      </Link>
    </main>
  );
}
