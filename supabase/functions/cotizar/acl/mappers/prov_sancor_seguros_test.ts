import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { ProvSancorSegurosACL } from "./prov_sancor_seguros.ts";
import type { HttpClient } from "../../../_shared/httpClient.ts";
import type { SolicitudCotizacion } from "../../../_shared/types.ts";

const solicitud: SolicitudCotizacion = {
  ramo: "automotor",
  conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
  coberturaDeseada: "terceros",
};

class FakeHttp {
  posts = 0;
  post(): Promise<unknown> {
    this.posts += 1;
    return Promise.reject(new Error("no debe haber red"));
  }
}

function acl(fake: FakeHttp): ProvSancorSegurosACL {
  return new ProvSancorSegurosACL(fake as unknown as HttpClient);
}

Deno.test("cotizar mockeado devuelve No disponible", async () => {
  const fake = new FakeHttp();
  const out = await acl(fake).cotizar(solicitud, new AbortController().signal);
  assertEquals(out, [{
    proveedorId: "prov_sancor_seguros",
    prima: 0,
    moneda: "ARS",
    cobertura: "No disponible",
    vigenciaDesde: "",
    vigenciaHasta: "",
    error: "No disponible",
    estimado: true,
  }]);
  assertEquals(fake.posts, 0);
});

Deno.test("signal.aborted devuelve error aborted", async () => {
  const fake = new FakeHttp();
  const c = new AbortController();
  c.abort();
  const out = await acl(fake).cotizar(solicitud, c.signal);
  assertEquals(out.length, 1);
  assertEquals(out[0].proveedorId, "prov_sancor_seguros");
  assertEquals(out[0].error, "aborted");
  assertEquals(out[0].estimado, true);
  assertEquals(out[0].prima, 0);
});

Deno.test("cotizar nunca llama a HttpClient.post", async () => {
  const fake = new FakeHttp();
  await acl(fake).cotizar(solicitud, new AbortController().signal);
  assertEquals(fake.posts, 0);
});
