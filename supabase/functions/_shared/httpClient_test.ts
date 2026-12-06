import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { HttpClient } from "./httpClient.ts";
import { AppError, ICircuitBreaker } from "./types.ts";

class CbAbierto implements ICircuitBreaker {
  isOpen(): boolean {
    return true;
  }
  recordSuccess(): void {}
  recordFailure(): void {}
}

class CbCerrado implements ICircuitBreaker {
  isOpen(): boolean {
    return false;
  }
  recordSuccess(): void {}
  recordFailure(): void {}
}

Deno.test("post con body string no serializa JSON y mergea headers", async () => {
  const llamadas: Array<{ url: string; init: RequestInit }> = [];
  const original = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    llamadas.push({ url: String(input), init: init ?? {} });
    return Promise.resolve(
      new Response(JSON.stringify({ access_token: "t" }), { status: 200 }),
    );
  };
  try {
    const http = new HttpClient("https://api.test", new CbCerrado());
    const out = await http.post<{ access_token: string }>(
      "/credenciales/v2/",
      "grant_type=password",
      new AbortController().signal,
      { "content-type": "application/x-www-form-urlencoded", Authorization: "Bearer x" },
    );
    assertEquals(out.access_token, "t");
    assertEquals(llamadas.length, 1);
    assertEquals(llamadas[0].init.body, "grant_type=password");
    const headers = new Headers(llamadas[0].init.headers);
    assertEquals(headers.get("content-type"), "application/x-www-form-urlencoded");
    assertEquals(headers.get("authorization"), "Bearer x");
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("get respeta path y headersOverride", async () => {
  const llamadas: Array<{ url: string; method?: string }> = [];
  const original = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    llamadas.push({ url: String(input), method: init?.method });
    return Promise.resolve(new Response(JSON.stringify([{ id: 1 }]), { status: 200 }));
  };
  try {
    const http = new HttpClient("https://api.test", new CbCerrado());
    const out = await http.get<Array<{ id: number }>>(
      "/generales/v1/localidades?q=7000",
      new AbortController().signal,
      { "Ocp-Apim-Subscription-Key": "k" },
    );
    assertEquals(out[0].id, 1);
    assertEquals(llamadas[0].url, "https://api.test/generales/v1/localidades?q=7000");
    assertEquals(llamadas[0].method, "GET");
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("HTTP no OK expone httpStatus en AppError", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = () =>
    Promise.resolve(new Response("no", { status: 401 }));
  try {
    const http = new HttpClient("https://api.test", new CbCerrado());
    let caught: unknown;
    try {
      await http.post("/x", {}, new AbortController().signal);
    } catch (err) {
      caught = err;
    }
    assertEquals(caught instanceof AppError, true);
    const app = caught as AppError;
    assertEquals(app.code, "HTTP_PROVEEDOR");
    assertEquals(app.httpStatus, 401);
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("circuito abierto no llama fetch", async () => {
  let fetchLlamado = false;
  const original = globalThis.fetch;
  globalThis.fetch = () => {
    fetchLlamado = true;
    return Promise.resolve(new Response("{}"));
  };
  try {
    const http = new HttpClient("https://api.test", new CbAbierto());
    let caught: unknown;
    try {
      await http.get("/x", new AbortController().signal);
    } catch (err) {
      caught = err;
    }
    assertEquals(fetchLlamado, false);
    assertEquals((caught as AppError).code, "CIRCUITO_ABIERTO");
  } finally {
    globalThis.fetch = original;
  }
});
