import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppNav, SeccionActual, type MenuItem } from "./app-nav";

let ruta = "/pendientes";
vi.mock("next/navigation", () => ({ usePathname: () => ruta }));

const ITEMS: MenuItem[] = [
  { href: "/pendientes", label: "Pendientes", seccion: "Pendientes", icono: "pendientes" },
  { href: "/perfil", label: "Perfil", seccion: "Mi perfil", icono: "perfil" },
];

describe("AppNav", () => {
  beforeEach(() => {
    ruta = "/pendientes";
  });

  it("muestra el ícono de cada ítem y marca el activo con aria-current", () => {
    const html = renderToStaticMarkup(<AppNav items={ITEMS} variante="inferior" />);
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>.*Pendientes/);
  });

  it("barra inferior: ícono de 24 px, texto de 12 px y borde superior sutil; inactivo en text-hint", () => {
    const html = renderToStaticMarkup(<AppNav items={ITEMS} variante="inferior" />);
    expect(html).toContain("border-t border-line-subtle");
    expect(html).toContain("size-6");
    expect(html).toContain("text-xs");
    expect(html).toContain("text-hint");
    expect(html).toContain("font-medium text-primary");
  });

  it("menú lateral: ícono de 20 px y fondo suave en el activo", () => {
    const html = renderToStaticMarkup(<AppNav items={ITEMS} variante="lateral" />);
    expect(html).toContain("size-5");
    expect(html).toContain("bg-brand-subtle");
  });

  it("un ítem sigue activo en las rutas que cuelgan de él", () => {
    ruta = "/perfil/contrasena";
    const html = renderToStaticMarkup(<AppNav items={ITEMS} variante="inferior" />);
    expect(html).toMatch(/aria-current="page"[^>]*>.*Perfil/);
  });
});

describe("ítem Cotizar", () => {
  const COTIZAR: MenuItem = { href: "/cotizar", label: "Cotizar", seccion: "Cotizar", icono: "cotizar" };

  it("se dibuja con su ícono y queda activo en /cotizar y en las pantallas que cuelgan de él", () => {
    for (const r of ["/cotizar", "/cotizar/asegurado/nuevo"]) {
      ruta = r;
      const html = renderToStaticMarkup(<AppNav items={[COTIZAR, ...ITEMS]} variante="inferior" />);
      expect(html.match(/<svg/g)).toHaveLength(3);
      expect(html).toMatch(/aria-current="page"[^>]*>.*Cotizar/);
    }
  });

  it("no queda activo en otra sección", () => {
    ruta = "/pendientes";
    const html = renderToStaticMarkup(<AppNav items={[COTIZAR, ...ITEMS]} variante="inferior" />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).not.toMatch(/aria-current="page"[^>]*>(?:(?!<\/a>).)*Cotizar/);
  });
});

describe("SeccionActual", () => {
  it("un ítem con `sinVolver` muestra su sección también en las pantallas que cuelgan de él (traen su propio «‹ Volver»)", () => {
    ruta = "/cotizar/asegurado";
    const items: MenuItem[] = [{ href: "/cotizar", label: "Cotizar", seccion: "Cotizar", icono: "cotizar", sinVolver: true }];
    const html = renderToStaticMarkup(<SeccionActual items={items} />);
    expect(html).toContain("Cotizar");
    expect(html).not.toContain("<a ");
  });

  it("en la pantalla principal muestra el nombre de la sección", () => {
    ruta = "/perfil";
    expect(renderToStaticMarkup(<SeccionActual items={ITEMS} />)).toContain("Mi perfil");
  });

  it("en una pantalla que cuelga de la sección muestra el enlace de vuelta", () => {
    ruta = "/perfil/contrasena";
    const html = renderToStaticMarkup(<SeccionActual items={ITEMS} />);
    expect(html).toContain('href="/perfil"');
    expect(html).toContain("Perfil");
    expect(html).not.toContain("Mi perfil");
  });
});
