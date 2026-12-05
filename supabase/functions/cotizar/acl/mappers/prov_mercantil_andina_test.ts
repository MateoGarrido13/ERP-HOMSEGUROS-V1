import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { ProvMercantilAndinaACL } from "./prov_mercantil_andina.ts";
import type { HttpClient } from "../../../_shared/httpClient.ts";
import type { SolicitudCotizacion } from "../../../_shared/types.ts";

const solicitud: SolicitudCotizacion = {
  ramo: "automotor",
  conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
  coberturaDeseada: "terceros",
  vehiculo: { marca: "VW", modelo: "Gol", anio: 2020, patente: "AB123CD" },
};

const wirePlanes = {
  id: 1,
  fecha_cotizacion: "2026-01-01",
  resultado: [
    {
      texto: "Terceros",
      producto: "T3",
      desglose: { total: { prema: 1200, iva: 100, premio: 1300 } },
    },
    {
      texto: "Todo riesgo",
      producto: "TR",
      desglose: { total: { prema: 3400, iva: 200, premio: 3600 } },
    },
  ],
};

class FakeHttp {
  calls: { path: string; body: unknown }[] = [];
  falla = false;
  respuesta = wirePlanes;

  post(path: string, body: unknown, _signal: AbortSignal): Promise<unknown> {
    this.calls.push({ path, body });
    if (this.falla) return Promise.reject(new Error("proveedor caido"));
    if (path.includes("credenciales")) {
      return Promise.resolve({ access_token: "tok", expires_in: 3600 });
    }
    return Promise.resolve(this.respuesta);
  }
}

function aclCon(fake: FakeHttp): ProvMercantilAndinaACL {
  return new ProvMercantilAndinaACL(fake as unknown as HttpClient);
}

function signal(): AbortSignal {
  return new AbortController().signal;
}

Deno.test("toProveedorRequest mapea localidad, vehiculo, comision, bonificacion y productor", async () => {
  const fake = new FakeHttp();
  await aclCon(fake).cotizar(solicitud, signal());
  const cotizar = fake.calls.find((c) => c.path.includes("/cotizaciones/v2/auto"));
  const body = cotizar?.body as Record<string, unknown>;
  const localidad = body.localidad as Record<string, unknown>;
  const vehiculo = body.vehiculo as Record<string, unknown>;
  const productor = body.productor as Record<string, unknown>;
  assertEquals(localidad.codigo_postal, 0);
  assertEquals(vehiculo.infoauto, 0);
  assertEquals(vehiculo.anio, 2020);
  assertEquals(body.comision, 0);
  assertEquals(body.bonificacion, 0);
  assertEquals(productor.id, 0);
});

Deno.test("cotizar mapea cada plan de resultado[] a CotizacionCanonica", async () => {
  const fake = new FakeHttp();
  const out = await aclCon(fake).cotizar(solicitud, signal());
  assertEquals(out.length, 2);
  assertEquals(out[0].proveedorId, "prov_mercantil_andina");
  assertEquals(out[0].estimado, false);
  assertEquals(out[0].prima, 1200);
  assertEquals(out[0].cobertura, "Terceros");
  assertEquals(out[1].prima, 3400);
  assertEquals(out[1].cobertura, "Todo riesgo");
  assertEquals(out[1].proveedorId, "prov_mercantil_andina");
});

Deno.test("si HttpClient.post lanza, cotizar devuelve un error canónico", async () => {
  const fake = new FakeHttp();
  fake.falla = true;
  const out = await aclCon(fake).cotizar(solicitud, signal());
  assertEquals(out.length, 1);
  assertEquals(out[0].proveedorId, "prov_mercantil_andina");
  assertEquals(out[0].prima, 0);
  assertEquals(out[0].estimado, true);
  assertEquals(out[0].error, "proveedor caido");
});
