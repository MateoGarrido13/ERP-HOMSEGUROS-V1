// Cliente HTTP controlado por Circuit Breaker — esqueleto
// Paso 08 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Usa fetch nativo, respeta AbortSignal, notifica al CB.

import { ICircuitBreaker, AppError } from "./types.ts";

export class HttpClient {
  baseUrl: string;
  circuitBreaker: ICircuitBreaker;

  constructor(baseUrl: string, circuitBreaker: ICircuitBreaker) {
    this.baseUrl = baseUrl;
    this.circuitBreaker = circuitBreaker;
  }

  async post<T>(path: string, body: unknown, signal: AbortSignal): Promise<T> {
    // Fail-fast si el circuito está abierto
    if (this.circuitBreaker.isOpen()) {
      throw new AppError("Circuito abierto para este proveedor", "CIRCUITO_ABIERTO");
    }

    // TODO: implementar fetch con baseUrl + path, headers content-type, signal
    // Si fetch ok y JSON parseable: recordSuccess() y retornar body como T
    // Si fetch lanza, abort, o status >= 400: recordFailure() y lanzar AppError
    throw new Error("not implemented");
  }
}