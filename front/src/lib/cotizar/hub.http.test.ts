import { describe, expect, it, vi } from "vitest";

import type { PlanCotizado, SolicitudHub } from "./hub";
import { HubCotizacionesHttp } from "./hub.http";

const URL_HUB = "http://127.0.0.1:54321/functions/v1/cotizar";

const solicitud: SolicitudHub = {
  ramo: "automotor",
  vehiculo: { marca: "Chevrolet", modelo: "Onix 1.2 LT", anio: 2021, patente: "AB123CD" },
  codigoPostal: "7000",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 18400000,
};

const plan: PlanCotizado = {
  proveedorId: "prov_mercantil_andina",
  prima: 38900,
  moneda: "ARS",
  cobertura: "Terceros completo",
  vigenciaDesde: "2026-12-10",
  vigenciaHasta: "2027-06-10",
  estimado: false,
};

// Un plan que el hub devuelve cuando el proveedor falló: prima 0 y `error` con el motivo.
const planConError: PlanCotizado = {
  proveedorId: "prov_mercantil_andina",
  prima: 0,
  moneda: "ARS",
  cobertura: "",
  vigenciaDesde: "",
  vigenciaHasta: "",
  error: "localidad no encontrada",
  estimado: false,
};

const respuesta = (cuerpo: unknown, status = 200) =>
  new Response(typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json" },
  });

const hubCon = (fetchImpl: typeof fetch, tiempoEsperaMs?: number) =>
  new HubCotizacionesHttp({ url: URL_HUB, fetchImpl, tiempoEsperaMs });

// Un fetch que no responde nunca y respeta la señal, como el real.
const fetchColgado: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

describe("HubCotizacionesHttp (ERP-330)", () => {
  it("manda un POST con la solicitud en JSON a la URL del hub", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(respuesta([plan]));
    await hubCon(fetchImpl).cotizar(solicitud);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_HUB);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual(solicitud);
  });

  it("manda el token del PAS como Bearer", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(respuesta([plan]));
    await hubCon(fetchImpl).cotizar(solicitud, { token: "abc.def.ghi" });
    const init = fetchImpl.mock.calls[0][1] as RequestInit;
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer abc.def.ghi");
  });

  it("sin token no manda cabecera Authorization", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(respuesta([plan]));
    await hubCon(fetchImpl).cotizar(solicitud);
    const init = fetchImpl.mock.calls[0][1] as RequestInit;
    expect(new Headers(init.headers).has("authorization")).toBe(false);
  });

  it("200 con planes devuelve ok con los planes", async () => {
    const r = await hubCon(vi.fn().mockResolvedValue(respuesta([plan, { ...plan, cobertura: "Todo riesgo" }]))).cotizar(solicitud);
    expect(r).toEqual({ tipo: "ok", planes: [plan, { ...plan, cobertura: "Todo riesgo" }] });
  });

  it("200 con un plan con error es una respuesta parcial: sigue siendo ok y conserva el error", async () => {
    const r = await hubCon(vi.fn().mockResolvedValue(respuesta([plan, planConError]))).cotizar(solicitud);
    expect(r).toEqual({ tipo: "ok", planes: [plan, planConError] });
  });

  it("200 con lista vacía devuelve ok sin planes", async () => {
    expect(await hubCon(vi.fn().mockResolvedValue(respuesta([]))).cotizar(solicitud)).toEqual({ tipo: "ok", planes: [] });
  });

  it.each([400, 401, 405, 500, 502])("status %i devuelve error_hub con ese status", async (status) => {
    const r = await hubCon(vi.fn().mockResolvedValue(respuesta({ error: { code: "X" } }, status))).cotizar(solicitud);
    expect(r).toEqual({ tipo: "error_hub", status });
  });

  it.each([
    ["no es una lista", { planes: [plan] }],
    ["un plan sin prima", [{ ...plan, prima: undefined }]],
    ["una prima que no es número", [{ ...plan, prima: "38900" }]],
    ["una moneda desconocida", [{ ...plan, moneda: "EUR" }]],
    ["un plan que no es objeto", [null]],
    ["estimado ausente", [{ ...plan, estimado: undefined }]],
  ])("200 con una respuesta inválida (%s) devuelve error_hub y no un resultado a medias", async (_caso, cuerpo) => {
    const r = await hubCon(vi.fn().mockResolvedValue(respuesta(cuerpo))).cotizar(solicitud);
    expect(r).toEqual({ tipo: "error_hub", status: 200 });
  });

  it("200 con un cuerpo que no es JSON devuelve error_hub", async () => {
    const r = await hubCon(vi.fn().mockResolvedValue(respuesta("<html>"))).cotizar(solicitud);
    expect(r).toEqual({ tipo: "error_hub", status: 200 });
  });

  it("si el hub no responde dentro del tiempo de espera devuelve timeout", async () => {
    expect(await hubCon(fetchColgado, 20).cotizar(solicitud)).toEqual({ tipo: "timeout" });
  });

  it("si el hub contesta las cabeceras y se cuelga leyendo el cuerpo también devuelve timeout", async () => {
    const fetchImpl: typeof fetch = (_url, init) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      } as Response);
    expect(await hubCon(fetchImpl, 20).cotizar(solicitud)).toEqual({ tipo: "timeout" });
  });

  it("si la red falla devuelve sin_conexion", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    expect(await hubCon(fetchImpl).cotizar(solicitud)).toEqual({ tipo: "sin_conexion" });
  });

  it("nunca lanza: un error inesperado de fetch también devuelve un resultado", async () => {
    const fetchImpl = vi.fn().mockRejectedValue("boom");
    await expect(hubCon(fetchImpl).cotizar(solicitud)).resolves.toEqual({ tipo: "sin_conexion" });
  });

  it("espera 30 segundos por defecto: más que los 25 s con que el hub corta a Mercantil", async () => {
    const señal = vi.spyOn(AbortSignal, "timeout");
    await hubCon(vi.fn().mockResolvedValue(respuesta([plan]))).cotizar(solicitud);
    expect(señal).toHaveBeenCalledWith(30_000);
    señal.mockRestore();
  });
});
