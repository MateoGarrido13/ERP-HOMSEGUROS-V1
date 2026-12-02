import { redirect } from "next/navigation";

import { SelectorRamo } from "../../../components/cotizar/selector-ramo";
import { verifySession } from "../../../lib/auth/dal";
import { inicioDelRol } from "../../../lib/auth/validation";

// CU-09: primera pantalla del flujo de cotización. Elegir un ramo habilitado
// abre "Datos del asegurado"; no consulta compañías ni crea nada (CA-4).
export default async function CotizarPage() {
  const { rol } = await verifySession();
  if (rol !== "pas") {
    redirect(inicioDelRol(rol));
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-4 md:p-6 lg:mx-0 lg:max-w-[calc(880px+4rem)] lg:gap-4 lg:p-8">
      <h1 className="font-sans text-xl font-semibold leading-7 tracking-tight text-title lg:text-[26px] lg:leading-[34px]">
        Elegí la cobertura
      </h1>
      <SelectorRamo />
    </main>
  );
}
