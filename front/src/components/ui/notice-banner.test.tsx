import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { NoticeBanner } from "./notice-banner";

describe("NoticeBanner", () => {
  it("error: colores de danger, rounded-lg e ícono de alerta decorativo", () => {
    const html = renderToStaticMarkup(<NoticeBanner variante="error">Email o contraseña incorrectos.</NoticeBanner>);
    expect(html).toContain("rounded-lg border");
    expect(html).toContain("border-danger-border bg-danger-bg text-danger");
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Email o contraseña incorrectos.");
    expect(html).not.toContain("rounded-xl");
  });

  it("aviso: colores neutros y sin ícono", () => {
    const html = renderToStaticMarkup(<NoticeBanner variante="aviso">Contraseña actualizada.</NoticeBanner>);
    expect(html).toContain("border-line bg-stage text-title");
    expect(html).not.toContain("<svg");
    expect(html).toContain("Contraseña actualizada.");
  });

  it("conserva role y tabIndex para llevar el foco al mensaje", () => {
    const html = renderToStaticMarkup(
      <NoticeBanner variante="error" role="alert" tabIndex={-1}>
        Falló
      </NoticeBanner>,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('tabindex="-1"');
  });

  it("acepta una clase extra sin perder las propias", () => {
    const html = renderToStaticMarkup(
      <NoticeBanner variante="error" className="lg:col-span-2">
        Falló
      </NoticeBanner>,
    );
    expect(html).toContain("lg:col-span-2");
    expect(html).toContain("bg-danger-bg");
  });
});
