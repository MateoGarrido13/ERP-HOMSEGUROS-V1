// Cliente HTTP controlado por Circuit Breaker — paso 08
// fetch nativo, respeta AbortSignal, notifica al CB antes y después de cada llamada.

import { ICircuitBreaker, AppError } from "./types.ts";

export class HttpClient {
  baseUrl: string;
  circuitBreaker: ICircuitBreaker;

  constructor(baseUrl: string, circuitBreaker: ICircuitBreaker) {
    this.baseUrl = baseUrl;
    this.circuitBreaker = circuitBreaker;
  }

  async post<T>(path: string, body: unknown, signal: AbortSignal): Promise<T> {
    if (this.circuitBreaker.isOpen()) {
      throw new AppError("Circuito abierto para este proveedor", "CIRCUITO_ABIERTO");
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
        signal,
      });
    } catch (error) {
      this.circuitBreaker.recordFailure();
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("Petición abortada por el cliente", "ABORTED");
      }
      throw new AppError(
        error instanceof Error ? error.message : String(error),
        "HTTP_PROVEEDOR"
      );
    }

    if (!response.ok) {
      this.circuitBreaker.recordFailure();
      throw new AppError(`HTTP ${response.status}`, "HTTP_PROVEEDOR");
    }

    let parsed: unknown;
    try {
      parsed = await response.json();
    } catch (error) {
      this.circuitBreaker.recordFailure();
      throw new AppError(
        error instanceof Error ? error.message : String(error),
        "HTTP_PROVEEDOR"
      );
    }

    this.circuitBreaker.recordSuccess();
    return parsed as T;
  }
}
