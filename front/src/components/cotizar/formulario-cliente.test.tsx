import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/cotizar/asegurado/nuevo",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

import type { ClienteResumen } from "../../lib/cotizar/clientes";
import { FORMULARIO_VACIO, validarFormularioCliente, type DatosFormularioCliente } from "../../lib/cotizar/validaciones";
import { AvisoDocumento } from "./aviso-documento";
import { VistaFormularioCliente, type FaseFormulario } from "./formulario-cliente";

const DNI: DatosFormularioCliente = { ...FORMULARIO_VACIO, tipoDocumento: "DNI", numeroDocumento: "30123456", nombre: "Andrés", apellido: "Molina", email: "a@b.com", telefono: "3415550101" };
const CUIT: DatosFormularioCliente = { ...FORMULARIO_VACIO, tipoDocumento: "CUIT", razonSocial: "Del Sur SA" };
const MOLINA: ClienteResumen = { id: "c-1", nombre: "Andrés Molina", ramo: "AU", localidad: "Rosario", cantidadPolizas: 1 };
const nada = () => {};

const vista = (datos = FORMULARIO_VACIO, fase: FaseFormulario = { tipo: "editando" }, errores = {}) =>
  renderToStaticMarkup(
    <VistaFormularioCliente datos={datos} errores={errores} fase={fase} ramo="Automotor" onCambiar={nada} onEnviar={nada} onUsarExistente={nada} onCorregirDocumento={nada} onVolver={nada} />,
  );

describe("VistaFormularioCliente", () => {
  it("DNI: tipo y número, nombre y apellido, email, teléfono y comentarios (CA-6)", () => {
    const h = vista(DNI);
    for (const t of ["Nuevo cliente", "Automotor", "Tipo de documento", "Número de documento", "Nombre", "Apellido", "Email", "Teléfono", "Comentarios", "Cotizar ahora", "Volver"]) expect(h).toContain(t);
    expect(h).toContain('placeholder="7 u 8 números"');
    expect(h).not.toContain("Razón social");
  });

  it("CUIT: razón social en lugar de nombre y apellido (CA-6)", () => {
    const h = vista(CUIT);
    expect(h).toContain("Razón social");
    expect(h).toContain('placeholder="11 números"');
    expect(h).not.toContain("Apellido");
  });

  it("sin tipo elegido no muestra nombre ni razón social (spec 6)", () => {
    const h = vista();
    expect(h).not.toContain("Apellido");
    expect(h).not.toContain("Razón social");
  });

  it("errores por campo con aria-invalid y texto asociado (CA-7, CA-8)", () => {
    const h = vista({ ...DNI, numeroDocumento: "12", email: "x" }, { tipo: "editando" }, validarFormularioCliente({ ...DNI, numeroDocumento: "12", email: "x" }));
    expect(h).toContain("El DNI debe tener 7 u 8 números");
    expect(h).toContain("Ingresá un email válido");
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('aria-describedby="numeroDocumento-error"');
  });

  it("tipo sin elegir: «Elegí el tipo de documento»", () => {
    expect(vista(FORMULARIO_VACIO, { tipo: "editando" }, validarFormularioCliente(FORMULARIO_VACIO))).toContain("Elegí el tipo de documento");
  });

  it("enviando: botón deshabilitado con «Verificando…» (doble envío)", () => {
    const h = vista(DNI, { tipo: "enviando" });
    expect(h).toMatch(/<button[^>]*disabled=""[^>]*>Verificando…<\/button>/);
    expect(h).not.toContain("Cotizar ahora");
  });

  it("falla de verificación y sin conexión: aviso y «Reintentar» (CA-18)", () => {
    const falla = vista(DNI, { tipo: "falla" });
    expect(falla).toContain("No pudimos verificar el documento. Probá de nuevo.");
    expect(falla).toContain("Reintentar");
    expect(vista(DNI, { tipo: "sinConexion" })).toContain("Sin conexión. Revisá tu internet y probá de nuevo.");
  });

  it("documento ya cargado: aviso, tarjeta y botones (CA-15)", () => {
    const h = vista(DNI, { tipo: "duplicado", cliente: MOLINA });
    for (const t of ["Ya tenés un cliente con este documento", "Podés usar ese cliente para esta cotización.", "Andrés Molina", "DNI 30123456 · Automotor · Rosario", "Usar este cliente", "Corregir documento"]) expect(h).toContain(t);
    expect(h).not.toContain("Cotizar ahora");
  });
});

describe("AvisoDocumento", () => {
  it("sin localidad muestra solo documento y ramo", () => {
    const h = renderToStaticMarkup(<AvisoDocumento cliente={{ ...MOLINA, localidad: undefined }} documento="DNI 30123456" onUsar={nada} onCorregir={nada} />);
    expect(h).toContain("DNI 30123456 · Automotor<");
  });
});
