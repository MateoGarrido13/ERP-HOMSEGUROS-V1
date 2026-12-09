import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  aclsAutomotorPorDefecto,
  handleCotizar,
  orquestadorMercantil,
  TIEMPO_ESPERA_MERCANTIL_MS,
} from "./handler.ts";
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
  const res = await handleCotizar(post({ ramo: "vida" }), { servicio: spy });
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
    servicio: { cotizar: () => Promise.resolve([plan]) },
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
    servicio: { cotizar: () => Promise.resolve([]) },
  });
  assertEquals(res.status, 200);
  assertEquals(await res.json(), []);
});

Deno.test("lista de ACLs automotor por defecto es solo Mercantil (CA-15)", () => {
  const lista = aclsAutomotorPorDefecto(new HttpClient("https://example.invalid", getOrCreateCB("t")));
  assertEquals(lista.length, 1);
  assertEquals(lista[0].proveedorId, "prov_mercantil_andina");
});

Deno.test("un solo ServicioCotizacion; cotizar no usa supabase (paso 04)", async () => {
  const servicioSrc = await Deno.readTextFile(new URL("./servicio.ts", import.meta.url));
  const handlerSrc = await Deno.readTextFile(new URL("./handler.ts", import.meta.url));
  assertEquals(servicioSrc.includes("class ServicioCotizacion"), true);
  assertEquals(servicioSrc.includes("ServicioAutomotor"), false);
  assertEquals(servicioSrc.includes("ServicioHogar"), false);
  assertEquals(handlerSrc.includes("ServicioAutomotor"), false);
  assertEquals(handlerSrc.includes("ServicioHogar"), false);
  const cotizar = servicioSrc.slice(
    servicioSrc.indexOf("async cotizar"),
    servicioSrc.indexOf("private async registrarCotizaciones"),
  );
  assertEquals(cotizar.includes("this.supabase"), false);
});

Deno.test("handler no contiene 501 ni NOT_IMPLEMENTED (CA-14)", async () => {
  const handlerSrc = await Deno.readTextFile(new URL("./handler.ts", import.meta.url));
  assertEquals(handlerSrc.includes("501"), false);
  assertEquals(handlerSrc.includes("NOT_IMPLEMENTED"), false);
});

Deno.test("automotor sin vehiculo responde 400 sin invocar servicio", async () => {
  let llamado = false;
  const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
  const { vehiculo: _, ...sinVehiculo } = solicitudAuto;
  const res = await handleCotizar(post(sinVehiculo), { servicio: spy });
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: { code: "SOLICITUD_INVALIDA" } });
  assertEquals(llamado, false);
});

Deno.test("propiedad extra responde 400 SOLICITUD_INVALIDA", async () => {
  let llamado = false;
  const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
  const res = await handleCotizar(post({ ...solicitudAuto, extra: true }), { servicio: spy });
  assertEquals(res.status, 400);
  assertEquals(llamado, false);
});

Deno.test("campos opcionales canónicos llegan al servicio", async () => {
  let recibido: SolicitudCotizacion | undefined;
  const conOpcionales = {
    ...solicitudAuto,
    codigoPostal: "7000",
    uso: "particular" as const,
    gnc: false,
    ceroKm: false,
    sumaAsegurada: 1_000_000,
  };
  const res = await handleCotizar(post(conOpcionales), {
    servicio: {
      cotizar: (s) => {
        recibido = s;
        return Promise.resolve([]);
      },
    },
  });
  assertEquals(res.status, 200);
  assertEquals(recibido?.codigoPostal, "7000");
  assertEquals(recibido?.uso, "particular");
  assertEquals(recibido?.gnc, false);
});

Deno.test("handler no hardcodea apidev de Mercantil", async () => {
  const handlerSrc = await Deno.readTextFile(new URL("./handler.ts", import.meta.url));
  assertEquals(handlerSrc.includes("apidev.mercantilandina"), false);
});

Deno.test("index no usa CORS * (CA-28)", async () => {
  const indexSrc = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assertEquals(indexSrc.includes("access-control-allow-origin: *"), false);
  assertEquals(indexSrc.includes('origen === "*"'), true);
});

Deno.test("localidad e infoauto opcionales llegan al servicio (ERP-327)", async () => {
  let recibida: SolicitudCotizacion | undefined;
  const res = await handleCotizar(
    post({
      ...solicitudAuto,
      codigoPostal: "7000",
      localidad: "Tandil",
      vehiculo: { ...solicitudAuto.vehiculo, infoauto: 170499 },
    }),
    { servicio: { cotizar: (s) => { recibida = s; return Promise.resolve([]); } } },
  );
  assertEquals(res.status, 200);
  assertEquals(recibida?.localidad, "Tandil");
  assertEquals(recibida?.vehiculo?.infoauto, 170499);
});

Deno.test("localidad e infoauto inválidos responden 400 sin invocar servicio", async () => {
  const invalidos: unknown[] = [
    { localidad: "" },
    { localidad: "   " },
    { localidad: 7000 },
    { localidad: "x".repeat(101) },
    { vehiculo: { ...solicitudAuto.vehiculo, infoauto: "170499" } },
    { vehiculo: { ...solicitudAuto.vehiculo, infoauto: 0 } },
    { vehiculo: { ...solicitudAuto.vehiculo, infoauto: 1.5 } },
  ];
  for (const extra of invalidos) {
    let llamado = false;
    const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
    const res = await handleCotizar(post({ ...solicitudAuto, ...(extra as object) }), { servicio: spy });
    assertEquals(res.status, 400);
    assertEquals(await res.json(), { error: { code: "SOLICITUD_INVALIDA" } });
    assertEquals(llamado, false);
  }
});

Deno.test("Mercantil tiene timeout propio, mayor que los 4 s globales (ERP-327)", () => {
  const http = new HttpClient("https://example.test", getOrCreateCB("prov_mercantil_andina"));
  const orq = orquestadorMercantil(http);
  assertEquals(orq.tiempoEsperaMs, TIEMPO_ESPERA_MERCANTIL_MS);
  assertEquals(TIEMPO_ESPERA_MERCANTIL_MS > 4000, true);
  assertEquals(orq.proveedores.length, 1);
});

// ERP-330: el formulario del front no tiene fecha de nacimiento ni cobertura, y el ACL de Mercantil
// no los usa (ERP-241 SUP-8, PA-5). En automotor son opcionales; en hogar siguen siendo obligatorios.
Deno.test("automotor sin conductor ni coberturaDeseada responde 200 y llega al servicio (ERP-330)", async () => {
  let recibida: SolicitudCotizacion | undefined;
  const { conductor: _c, coberturaDeseada: _d, ...minima } = solicitudAuto;
  const res = await handleCotizar(post(minima), {
    servicio: { cotizar: (s) => { recibida = s; return Promise.resolve([]); } },
  });
  assertEquals(res.status, 200);
  assertEquals(recibida?.vehiculo?.patente, "AB123CD");
  assertEquals(recibida?.conductor, undefined);
  assertEquals(recibida?.coberturaDeseada, undefined);
});

Deno.test("automotor con conductor o coberturaDeseada inválidos sigue respondiendo 400 (ERP-330)", async () => {
  const invalidos: Record<string, unknown>[] = [
    { conductor: { dni: "30111222" } },
    { conductor: { dni: 30111222, fechaNacimiento: "1990-01-01" } },
    { conductor: null },
    { coberturaDeseada: "premium" },
    { coberturaDeseada: "TERCEROS" },
    { coberturaDeseada: null },
  ];
  const { conductor: _c, coberturaDeseada: _d, ...minima } = solicitudAuto;
  for (const extra of invalidos) {
    let llamado = false;
    const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
    const res = await handleCotizar(post({ ...minima, ...extra }), { servicio: spy });
    assertEquals(res.status, 400);
    assertEquals(await res.json(), { error: { code: "SOLICITUD_INVALIDA" } });
    assertEquals(llamado, false);
  }
});

Deno.test("hogar sin conductor o sin coberturaDeseada sigue respondiendo 400 (ERP-330)", async () => {
  const hogar = {
    ramo: "hogar",
    conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
    coberturaDeseada: "terceros",
    inmueble: { direccion: "Calle 1", tipoPropiedad: "casa" },
  };
  const { conductor: _c, ...sinConductor } = hogar;
  const { coberturaDeseada: _d, ...sinCobertura } = hogar;
  for (const body of [sinConductor, sinCobertura]) {
    let llamado = false;
    const spy = { cotizar: () => { llamado = true; return Promise.resolve([]); } };
    const res = await handleCotizar(post(body), { servicio: spy });
    assertEquals(res.status, 400);
    assertEquals(llamado, false);
  }
});

Deno.test("automotor con los campos que manda el front (sin conductor ni cobertura) llega completo (ERP-330)", async () => {
  let recibida: SolicitudCotizacion | undefined;
  const res = await handleCotizar(
    post({
      ramo: "automotor",
      vehiculo: { marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: 2021, patente: "AB123CD" },
      codigoPostal: "7000",
      localidad: "Tandil",
      uso: "particular",
      gnc: false,
      ceroKm: false,
      sumaAsegurada: 18_400_000,
    }),
    { servicio: { cotizar: (s) => { recibida = s; return Promise.resolve([]); } } },
  );
  assertEquals(res.status, 200);
  assertEquals(recibida?.sumaAsegurada, 18_400_000);
  assertEquals(recibida?.localidad, "Tandil");
});
