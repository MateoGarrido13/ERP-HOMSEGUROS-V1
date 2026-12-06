import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  ProvMercantilAndinaACL,
  resetMercantilTokenCacheForTests,
  setMercantilNowForTests,
} from "./prov_mercantil_andina.ts";
import * as mapperMod from "./prov_mercantil_andina.ts";
import type { HttpClient } from "../../../_shared/httpClient.ts";
import { AppError, type SolicitudCotizacion } from "../../../_shared/types.ts";

const ENV_KEYS = [
  "MERCANTIL_API_BASE",
  "MERCANTIL_SUBSCRIPTION_KEY",
  "MERCANTIL_CLIENT_ID",
  "MERCANTIL_USERNAME",
  "MERCANTIL_PASSWORD",
  "MERCANTIL_PRODUCTOR_ID",
  "MERCANTIL_COMISION",
  "MERCANTIL_BONIFICACION",
  "MERCANTIL_GRANT_TYPE",
] as const;

const solicitud: SolicitudCotizacion = {
  ramo: "automotor",
  conductor: { dni: "00000000-TEST", fechaNacimiento: "1990-01-01" },
  coberturaDeseada: "terceros",
  vehiculo: { marca: "VW", modelo: "Gol", anio: 2020, patente: "AA000TEST" },
  codigoPostal: "7000",
};

const wirePlanes = {
  id: 1,
  fecha_cotizacion: "2026-01-01T00:00:00.000Z",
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

interface Llamada {
  method: string;
  path: string;
  body: unknown;
  headers?: Record<string, string>;
}

class FakeHttp {
  calls: Llamada[] = [];
  localidades = [{ id: 20512, codigo_postal: 7000 }];
  vehiculos = [{ infoauto: 170499 }];
  cotizarFalla: unknown | null = null;
  cotizar401Restantes = 0;
  respuesta: typeof wirePlanes | { resultado: unknown[] } = wirePlanes;

  post(
    path: string,
    body: unknown,
    _signal: AbortSignal,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    this.calls.push({ method: "POST", path, body, headers });
    if (path.includes("credenciales")) {
      return Promise.resolve({ access_token: "tok", expires_in: 3600 });
    }
    if (this.cotizar401Restantes > 0) {
      this.cotizar401Restantes -= 1;
      return Promise.reject(new AppError("HTTP 401", "HTTP_PROVEEDOR", 401));
    }
    if (this.cotizarFalla) return Promise.reject(this.cotizarFalla);
    return Promise.resolve(this.respuesta);
  }

  get(
    path: string,
    _signal: AbortSignal,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    this.calls.push({ method: "GET", path, body: undefined, headers });
    if (path.includes("localidades")) return Promise.resolve(this.localidades);
    return Promise.resolve(this.vehiculos);
  }
}

function aclCon(fake: FakeHttp): ProvMercantilAndinaACL {
  return new ProvMercantilAndinaACL(fake as unknown as HttpClient);
}

function signal(): AbortSignal {
  return new AbortController().signal;
}

function cargarEnv(): void {
  Deno.env.set("MERCANTIL_API_BASE", "https://example.test");
  Deno.env.set("MERCANTIL_SUBSCRIPTION_KEY", "sub-key-test");
  Deno.env.set("MERCANTIL_CLIENT_ID", "client-test");
  Deno.env.set("MERCANTIL_USERNAME", "user-test");
  Deno.env.set("MERCANTIL_PASSWORD", "pass-test");
  Deno.env.set("MERCANTIL_PRODUCTOR_ID", "83645");
  Deno.env.delete("MERCANTIL_COMISION");
  Deno.env.delete("MERCANTIL_BONIFICACION");
  Deno.env.delete("MERCANTIL_GRANT_TYPE");
}

function limpiarEnv(): void {
  for (const k of ENV_KEYS) Deno.env.delete(k);
}

function prohibirFetch(): () => void {
  const original = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error("fetch real prohibido");
  };
  return () => {
    globalThis.fetch = original;
  };
}

function setup(): () => void {
  resetMercantilTokenCacheForTests();
  setMercantilNowForTests(() => 1_000_000);
  cargarEnv();
  const restoreFetch = prohibirFetch();
  return () => {
    restoreFetch();
    resetMercantilTokenCacheForTests();
    setMercantilNowForTests(() => Date.now());
    limpiarEnv();
  };
}

Deno.test("toProveedorRequest y toCanonical no están exportados", () => {
  const keys = Object.keys(mapperMod);
  assertEquals(keys.includes("toProveedorRequest"), false);
  assertEquals(keys.includes("toCanonical"), false);
});

Deno.test("sin codigoPostal no llama al proveedor", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    const { codigoPostal: _, ...sinCp } = solicitud;
    const out = await aclCon(fake).cotizar(sinCp, signal());
    assertEquals(out.length, 1);
    assertEquals(out[0].estimado, true);
    assertEquals(out[0].error, "falta el código postal");
    assertEquals(fake.calls.length, 0);
  } finally {
    restore();
  }
});

Deno.test("variable obligatoria faltante degrada sin lanzar ni fetch", async () => {
  const restore = setup();
  try {
    Deno.env.delete("MERCANTIL_PASSWORD");
    const fake = new FakeHttp();
    const out = await aclCon(fake).cotizar(solicitud, signal());
    assertEquals(out.length, 1);
    assertEquals(out[0].error, "proveedor no disponible");
    assertEquals(out[0].estimado, true);
    assertEquals(fake.calls.length, 0);
  } finally {
    restore();
  }
});

Deno.test("cotizar mapea cada plan con prima = premio y estimado false", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    const out = await aclCon(fake).cotizar(solicitud, signal());
    assertEquals(out.length, 2);
    assertEquals(out[0].proveedorId, "prov_mercantil_andina");
    assertEquals(out[0].estimado, false);
    assertEquals(out[0].prima, 1300);
    assertEquals(out[0].cobertura, "Terceros");
    assertEquals(out[1].prima, 3600);
    assertEquals(out[0].vigenciaDesde, "2026-01-01T00:00:00.000Z");
    assertEquals(out[0].vigenciaHasta, "2026-02-01T00:00:00.000Z");
  } finally {
    restore();
  }
});

Deno.test("body de cotizar resuelve localidad, uso/gnc y envía Bearer", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    await aclCon(fake).cotizar({ ...solicitud, uso: "comercial", gnc: true }, signal());
    const cred = fake.calls.find((c) => c.path.includes("/credenciales/v2/"));
    const loc = fake.calls.find((c) => c.path.includes("/localidades"));
    const cotizar = fake.calls.find((c) => c.path.includes("/cotizaciones/v2/auto"));
    assertEquals(typeof cred?.body, "string");
    assertEquals(String(cred?.body).includes("grant_type=password"), true);
    assertEquals(loc?.path.includes("q=7000"), true);
    const body = cotizar?.body as Record<string, unknown>;
    const localidad = body.localidad as Record<string, unknown>;
    const vehiculo = body.vehiculo as Record<string, unknown>;
    const productor = body.productor as Record<string, unknown>;
    assertEquals(localidad.id, 20512);
    assertEquals(localidad.codigo_postal, 7000);
    assertEquals(vehiculo.infoauto, 170499);
    assertEquals(vehiculo.uso, 2);
    assertEquals(vehiculo.gnc, true);
    assertEquals(body.periodo, 1);
    assertEquals(body.cuotas, 1);
    assertEquals((body.pago as { tipo_pago: string }).tipo_pago, "C");
    assertEquals(body.comision, 10);
    assertEquals(productor.id, 83645);
    assertEquals(cotizar?.headers?.Authorization, "Bearer tok");
    assertEquals(cotizar?.headers?.["content-type"] === undefined, true);
  } finally {
    restore();
  }
});

Deno.test("con token vigente dos cotizar piden un solo JWT", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    const acl = aclCon(fake);
    await acl.cotizar(solicitud, signal());
    await acl.cotizar(solicitud, signal());
    const jwt = fake.calls.filter((c) => c.path.includes("/credenciales/v2/"));
    assertEquals(jwt.length, 1);
  } finally {
    restore();
  }
});

Deno.test("renueva el token a 60s del vencimiento y no antes", async () => {
  const restore = setup();
  try {
    let ahora = 1_000_000;
    setMercantilNowForTests(() => ahora);
    const fake = new FakeHttp();
    const acl = aclCon(fake);
    await acl.cotizar(solicitud, signal());
    ahora = 1_000_000 + 3_540_000 - 1;
    await acl.cotizar(solicitud, signal());
    assertEquals(fake.calls.filter((c) => c.path.includes("/credenciales/v2/")).length, 1);
    ahora = 1_000_000 + 3_540_000;
    await acl.cotizar(solicitud, signal());
    assertEquals(fake.calls.filter((c) => c.path.includes("/credenciales/v2/")).length, 2);
  } finally {
    restore();
  }
});

Deno.test("si HttpClient lanza, cotizar devuelve un error de catálogo", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    fake.cotizarFalla = new Error("https://example.test/cotizaciones boom tok sub-key-test");
    const out = await aclCon(fake).cotizar(solicitud, signal());
    assertEquals(out.length, 1);
    assertEquals(out[0].prima, 0);
    assertEquals(out[0].estimado, true);
    assertEquals(out[0].error, "proveedor no disponible");
    assertEquals(out[0].error?.includes("https://"), false);
    assertEquals(out[0].error?.includes("tok"), false);
  } finally {
    restore();
  }
});

Deno.test("401 con token cacheado reintenta una vez", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    fake.cotizar401Restantes = 1;
    const out = await aclCon(fake).cotizar(solicitud, signal());
    assertEquals(out.length, 2);
    const jwt = fake.calls.filter((c) => c.path.includes("/credenciales/v2/"));
    const autos = fake.calls.filter((c) => c.path.includes("/cotizaciones/v2/auto"));
    assertEquals(jwt.length, 2);
    assertEquals(autos.length, 2);
  } finally {
    restore();
  }
});

Deno.test("401 reiterado degrada sin relanzar", async () => {
  const restore = setup();
  try {
    const fake = new FakeHttp();
    fake.cotizar401Restantes = 2;
    const out = await aclCon(fake).cotizar(solicitud, signal());
    assertEquals(out.length, 1);
    assertEquals(out[0].estimado, true);
    assertEquals(out[0].error, "proveedor no disponible");
  } finally {
    restore();
  }
});

Deno.test("localidad vacía y vehículo vacío degradan", async () => {
  const restore = setup();
  try {
    const fakeLoc = new FakeHttp();
    fakeLoc.localidades = [];
    const sinLoc = await aclCon(fakeLoc).cotizar(solicitud, signal());
    assertEquals(sinLoc[0].error, "localidad no encontrada");

    resetMercantilTokenCacheForTests();
    const fakeVeh = new FakeHttp();
    fakeVeh.vehiculos = [];
    const sinVeh = await aclCon(fakeVeh).cotizar(solicitud, signal());
    assertEquals(sinVeh[0].error, "vehículo no encontrado");
  } finally {
    restore();
  }
});

Deno.test("importar el módulo no exige env", () => {
  assertEquals(typeof ProvMercantilAndinaACL, "function");
});

Deno.test("fetch real en el ACL haría fallar el guard", async () => {
  const restore = setup();
  try {
    let mensaje = "";
    try {
      await globalThis.fetch("https://example.test");
    } catch (err) {
      mensaje = err instanceof Error ? err.message : String(err);
    }
    assertEquals(mensaje, "fetch real prohibido");
  } finally {
    restore();
  }
});
