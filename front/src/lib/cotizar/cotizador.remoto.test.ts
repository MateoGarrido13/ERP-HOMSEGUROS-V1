import { beforeEach, describe, expect, it, vi } from "vitest";

const cotizarVehiculoAccion = vi.fn();
vi.mock("./cotizador.acciones", () => ({ cotizarVehiculoAccion: (v: unknown) => cotizarVehiculoAccion(v) }));

import { CotizadorVehiculoRemoto } from "./cotizador.remoto";
import type { VehiculoCotizacion } from "./vehiculo";

const VEHICULO: VehiculoCotizacion = {
  patente: "AB123CD",
  marca: "VOLKSWAGEN",
  modelo: "GOL TREND",
  anio: 2020,
  codigoPostal: "7000",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 5000000,
};

beforeEach(() => vi.clearAllMocks());

describe("CotizadorVehiculoRemoto", () => {
  it("delega en la Server Action y devuelve su resultado", async () => {
    cotizarVehiculoAccion.mockResolvedValue({ tipo: "timeout" });
    expect(await new CotizadorVehiculoRemoto().cotizar(VEHICULO)).toEqual({ tipo: "timeout" });
    expect(cotizarVehiculoAccion).toHaveBeenCalledWith(VEHICULO);
  });

  it("si la acción falla (red, versión vieja del front) devuelve sin_conexion y no lanza", async () => {
    cotizarVehiculoAccion.mockRejectedValue(new Error("Failed to find Server Action"));
    expect(await new CotizadorVehiculoRemoto().cotizar(VEHICULO)).toEqual({ tipo: "sin_conexion" });
  });
});
