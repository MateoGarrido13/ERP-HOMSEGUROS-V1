import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DataCard } from "./data-card";

const FILAS = [
  { etiqueta: "Nombre", valor: "Laura Benítez" },
  { etiqueta: "Rol", valor: "PAS" },
  { etiqueta: "Matrícula", valor: "12345" },
  { etiqueta: "Organización", valor: "Benítez Seguros" },
  { etiqueta: "Teléfono", valor: "11 5555-1234" },
];

describe("DataCard", () => {
  const html = renderToStaticMarkup(<DataCard filas={FILAS} />);

  it("es una lista de definición con una fila por dato, en el orden recibido", () => {
    expect(html.startsWith("<dl")).toBe(true);
    expect(html.match(/<dt/g)).toHaveLength(5);
    expect(html.match(/<dd/g)).toHaveLength(5);
    const etiquetas = [...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((m) => m[1]);
    expect(etiquetas).toEqual(FILAS.map((f) => f.etiqueta));
  });

  it("muestra las etiquetas tal cual, sin pasarlas a mayúsculas", () => {
    expect(html).toContain(">Matrícula</dt>");
    expect(html).not.toContain("uppercase");
    expect(html).not.toContain("MATRÍCULA");
  });

  it("usa el estilo del diseño: borde, divisores, filas, etiqueta de 12 px y valor de 14 px regular", () => {
    expect(html).toContain("rounded-lg border border-line");
    expect(html).toContain("divide-y divide-line-subtle");
    expect(html.match(/class="px-4 py-3"/g)).toHaveLength(5);
    expect(html).toContain('class="text-xs text-hint"');
    expect(html).toContain('class="mt-1 text-sm text-title"');
    expect(html).not.toContain("font-light");
  });

  it("acepta un enlace como valor", () => {
    const conLink = renderToStaticMarkup(
      <DataCard filas={[{ etiqueta: "Correo", valor: <a href="mailto:a@b.com">a@b.com</a> }]} />,
    );
    expect(conLink).toContain('<dd class="mt-1 text-sm text-title"><a href="mailto:a@b.com">');
  });
});

describe("DataCard · claves e id", () => {
  it("acepta dos filas con la misma etiqueta sin repetir claves de React", () => {
    const errores: unknown[][] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => errores.push(args);
    try {
      const html = renderToStaticMarkup(
        <DataCard
          filas={[
            { etiqueta: "Teléfono", valor: "1" },
            { etiqueta: "Teléfono", valor: "2" },
          ]}
        />,
      );
      expect(html.match(/<dt/g)).toHaveLength(2);
    } finally {
      console.error = original;
    }
    expect(errores).toEqual([]);
  });

  it("pasa el id a la lista, para usarla como detalle con aria-controls", () => {
    expect(renderToStaticMarkup(<DataCard id="aviso-1" filas={FILAS} />)).toContain('id="aviso-1"');
  });
});
