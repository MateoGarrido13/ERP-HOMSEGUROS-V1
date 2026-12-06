// Cliente HTTP controlado por Circuit Breaker — paso 08
// fetch nativo, respeta AbortSignal, notifica al CB antes y después de cada llamada.
// GET/headers/body string: ERP-241 (aditivo; POST JSON de 3 args sigue igual).

import { ICircuitBreaker, AppError } from "./types.ts";

export class HttpClient {
  baseUrl: string;
  circuitBreaker: ICircuitBreaker;

  constructor(baseUrl: string, circuitBreaker: ICircuitBreaker) {
    this.baseUrl = baseUrl;
    this.circuitBreaker = circuitBreaker;
  }

  async post<T>(
    path: string,
    body: unknown,
    signal: AbortSignal,
    headersOverride?: Record<string, string>,
  ): Promise<T> {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      ...headersOverride,
    };
    const payload = typeof body === "string" ? body : JSON.stringify(body);
    return this.request<T>("POST", path, signal, headers, payload);
  }

  async get<T>(
    path: string,
    signal: AbortSignal,
    headersOverride?: Record<string, string>,
  ): Promise<T> {
    return this.request<T>("GET", path, signal, { ...headersOverride });
  }

  private async request<T>(
    method: "GET" | "POST",
    path: string,
    signal: AbortSignal,
    headers: Record<string, string>,
    body?: string,
  ): Promise<T> {
    if (this.circuitBreaker.isOpen()) {
      throw new AppError("Circuito abierto para este proveedor", "CIRCUITO_ABIERTO");
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        body,
        headers,
        signal,
      });
    } catch (error) {
      this.circuitBreaker.recordFailure();
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("Petición abortada por el cliente", "ABORTED");
      }
      throw new AppError(
        error instanceof Error ? error.message : String(error),
        "HTTP_PROVEEDOR",
      );
    }

    if (!response.ok) {
      this.circuitBreaker.recordFailure();
      throw new AppError(`HTTP ${response.status}`, "HTTP_PROVEEDOR", response.status);
    }

    let parsed: unknown;
    try {
      parsed = await response.json();
    } catch (error) {
      this.circuitBreaker.recordFailure();
      throw new AppError(
        error instanceof Error ? error.message : String(error),
        "HTTP_PROVEEDOR",
      );
    }

    this.circuitBreaker.recordSuccess();
    return parsed as T;
  }
}
