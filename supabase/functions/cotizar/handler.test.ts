import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { aclsAutomotorPorDefecto, handleCotizar } from "./handler.ts";
import { HttpClient } from "../_shared/httpClient.ts";
import { getOrCreateCB } from "../_shared/circuitBreaker.ts";
import type { CotizacionCanonica, SolicitudCotizacion } from "../_shared/types.ts";

const solicitudAuto: SolicitudCotizacion = {
  ramo: "automotor",
  conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
  coberturaDeseada: "terceros",
  vehiculo: { marca: "VW", modelo: "Gol", anio: 2020, patente: "AB123CD" },
};

function post(body: unknown): Request {
  return new Request("https://example.local/cotizar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.test("GET responde 405 con envelope ADR-005", async () => {
  const res = await handleCotizar(new Request("https://example.local/cotizar", { method: "GET" }));
  assertEquals(res.status, 405);
  const json = await res.json();
  assertEquals(json, { error: { code: "METODO_NO_PERMITIDO" } });
});

Deno.test("JSON inválido responde 400 BODY_INVALIDO", async () => {
  const res = await handleCotizar(
    new Request("https://example.local/cotizar", {
      method: "POST",
      body: "{",
    })
  );
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: { code: "BODY_INVALIDO" } });
});

Deno.test("forma inválida responde 400 SOLICITUD_INVALIDA sin invocar servicio (CA-18)", async () => {
  let llamado = false;
  const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
  const res = await handleCotizar(post({ ramo: "vida" }), { automotor: spy, hogar: spy });
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: { code: "SOLICITUD_INVALIDA" } });
  assertEquals(llamado, false);
});

Deno.test("automotor válido con puerto inyectado responde 200 y no 501", async () => {
  const plan: CotizacionCanonica = {
    proveedorId: "prov_mercantil_andina",
    prima: 1,
    moneda: "ARS",
    cobertura: "terceros",
    vigenciaDesde: "2026-01-01",
    vigenciaHasta: "2027-01-01",
    estimado: false,
  };
  const res = await handleCotizar(post(solicitudAuto), {
    automotor: { cotizar: () => Promise.resolve([plan]) },
  });
  assertEquals(res.status, 200);
  assertEquals(await res.json(), [plan]);
});

Deno.test("hogar válido con lista vacía inyectada responde 200 []", async () => {
  const solicitudHogar: SolicitudCotizacion = {
    ramo: "hogar",
    conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
    coberturaDeseada: "terceros",
    inmueble: { direccion: "Calle 1", tipoPropiedad: "casa" },
  };
  const res = await handleCotizar(post(solicitudHogar), {
    hogar: { cotizar: () => Promise.resolve([]) },
  });
  assertEquals(res.status, 200);
  assertEquals(await res.json(), []);
});

Deno.test("lista de ACLs automotor por defecto es solo Mercantil (CA-15)", () => {
  const lista = aclsAutomotorPorDefecto(new HttpClient("https://example.invalid", getOrCreateCB("t")));
  assertEquals(lista.length, 1);
  assertEquals(lista[0].proveedorId, "prov_mercantil_andina");
});

Deno.test("handler y servicio no mencionan SupabaseClient (CA-19)", async () => {
  const handlerSrc = await Deno.readTextFile(new URL("./handler.ts", import.meta.url));
  const servicioSrc = await Deno.readTextFile(new URL("./servicio.ts", import.meta.url));
  assertEquals(handlerSrc.includes("SupabaseClient"), false);
  assertEquals(servicioSrc.includes("SupabaseClient"), false);
});

Deno.test("handler no contiene 501 ni NOT_IMPLEMENTED (CA-14)", async () => {
  const handlerSrc = await Deno.readTextFile(new URL("./handler.ts", import.meta.url));
  assertEquals(handlerSrc.includes("501"), false);
  assertEquals(handlerSrc.includes("NOT_IMPLEMENTED"), false);
});

Deno.test("index no usa CORS * (CA-28)", async () => {
  const indexSrc = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assertEquals(indexSrc.includes("access-control-allow-origin: *"), false);
  assertEquals(indexSrc.includes('origen === "*"'), true);
});
