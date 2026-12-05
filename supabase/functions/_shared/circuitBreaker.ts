// Circuit Breaker — esqueleto (ADR-003 diferido, trip no implementado)
// Paso 07 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Solo guarda proveedorId y opciones; los métodos son no-ops con TODO.

import { ICircuitBreaker, CircuitBreakerOpciones } from "./types.ts";

export class CircuitBreakerImpl implements ICircuitBreaker {
  proveedorId: string;
  opciones: CircuitBreakerOpciones;

  constructor(proveedorId: string, opciones: CircuitBreakerOpciones) {
    this.proveedorId = proveedorId;
    this.opciones = opciones;
  }

  isOpen(): boolean {
    // TODO ADR-003: trip diferido — por ahora siempre false
    return false;
  }

  recordSuccess(): void {
    // TODO ADR-003: no-op en v1
  }

  recordFailure(): void {
    // TODO ADR-003: no-op en v1
  }
}

// Registry singleton por worker
export const circuitBreakerRegistry: Map<string, CircuitBreakerImpl> = new Map();

// Opciones por defecto (documentan el futuro, no se usan en v1)
const OPCIONES_POR_DEFECTO: CircuitBreakerOpciones = {
  umbralFallas: 5,
  ventanaMs: 10_000,
  tiempoRecuperacionMs: 30_000,
};

export function getOrCreateCB(proveedorId: string): CircuitBreakerImpl {
  let cb = circuitBreakerRegistry.get(proveedorId);
  if (!cb) {
    cb = new CircuitBreakerImpl(proveedorId, OPCIONES_POR_DEFECTO);
    circuitBreakerRegistry.set(proveedorId, cb);
  }
  return cb;
}