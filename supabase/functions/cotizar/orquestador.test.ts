import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { Orquestador } from "./orquestador.ts";
import type {
  CotizacionCanonica,
  IProveedorACL,
  SolicitudCotizacion,
} from "../_shared/types.ts";

const solicitud: SolicitudCotizacion = {
  ramo: "automotor",
  conductor: { dni: "30111222", fechaNacimiento: "1990-01-01" },
  coberturaDeseada: "terceros",
};

function plan(proveedorId: string, cobertura: string): CotizacionCanonica {
  return {
    proveedorId,
    prima: 10,
    moneda: "ARS",
    cobertura,
    vigenciaDesde: "2026-01-01",
    vigenciaHasta: "2027-01-01",
    estimado: false,
  };
}

class AclOk implements IProveedorACL {
  constructor(
    readonly proveedorId: string,
    private readonly planes: CotizacionCanonica[]
  ) {}
  cotizar(): Promise<CotizacionCanonica[]> {
    return Promise.resolve(this.planes);
  }
}

class AclFalla implements IProveedorACL {
  readonly proveedorId = "prov_falla";
  cotizar(): Promise<CotizacionCanonica[]> {
    return Promise.reject(new Error("timeout proveedor"));
  }
}

Deno.test("lista vacía devuelve array vacío", async () => {
  const orq = new Orquestador([]);
  const out = await orq.cotizarEnParalelo(solicitud);
  assertEquals(out, []);
});

Deno.test("aplana planes de varios ACL fulfilled", async () => {
  const orq = new Orquestador([
    new AclOk("a", [plan("a", "A1"), plan("a", "A2")]),
    new AclOk("b", [plan("b", "B1")]),
  ]);
  const out = await orq.cotizarEnParalelo(solicitud);
  assertEquals(out.map((p) => p.cobertura), ["A1", "A2", "B1"]);
});

Deno.test("un rechazo no tumba al resto y usa proveedorId", async () => {
  const orq = new Orquestador([
    new AclOk("a", [plan("a", "A1")]),
    new AclFalla(),
  ]);
  const out = await orq.cotizarEnParalelo(solicitud);
  assertEquals(out.length, 2);
  assertEquals(out[0].cobertura, "A1");
  assertEquals(out[1].proveedorId, "prov_falla");
  assertEquals(out[1].estimado, true);
  assertEquals(out[1].prima, 0);
  assertEquals(out[1].error, "proveedor no disponible");
});

class AclCuelga implements IProveedorACL {
  readonly proveedorId = "prov_lento";
  cotizar(): Promise<CotizacionCanonica[]> {
    return new Promise(() => {});
  }
}

Deno.test({
  name: "ACL que ignora AbortSignal no extiende la respuesta (CA-17)",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const inicio = Date.now();
    const orq = new Orquestador(
      [new AclOk("prov_rapido", [plan("prov_rapido", "R1")]), new AclCuelga()],
      40,
    );
    const out = await orq.cotizarEnParalelo(solicitud);
    const ms = Date.now() - inicio;
    assertEquals(ms < 1000, true);
    assertEquals(out.some((p) => p.proveedorId === "prov_rapido" && p.cobertura === "R1"), true);
    const lento = out.find((p) => p.proveedorId === "prov_lento");
    assertEquals(lento?.estimado, true);
    assertEquals(lento?.prima, 0);
    assertEquals(lento?.error, "sin respuesta del proveedor");
  },
});
