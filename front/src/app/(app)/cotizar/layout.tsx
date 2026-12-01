import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { CotizacionProvider } from "../../../components/cotizar/cotizacion-provider";
import { verifySession } from "../../../lib/auth/dal";
import { inicioDelRol } from "../../../lib/auth/validation";

// Cotizar es solo del PAS (RN-1): el rol de red que entra por URL va a su inicio
// (`/red`). El layout guarda la cotización en curso mientras dura el flujo.
export default async function CotizarLayout({ children }: { children: ReactNode }) {
  const { rol } = await verifySession();
  if (rol !== "pas") {
    redirect(inicioDelRol(rol));
  }

  return <CotizacionProvider>{children}</CotizacionProvider>;
}
