import { describe, expect, it, vi } from "vitest";

import type { CotizadorVehiculo } from "./cotizador";
import { consultarCotizacion } from "./consulta";
import type { ResultadoHub } from "./hub";
import type { VehiculoCotizacion } from "./vehiculo";

const vehiculo = (): VehiculoCotizacion => ({
  patente: "AB123CD",
  marca: "Chevrolet",
  modelo: "Onix 1.2 LT",
  anio: 2021,
  codigoPostal: "7000",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 18400000,
});

const OK: ResultadoHub = { tipo: "ok", planes: [] };

// Un cotizador que responde cuando el test lo decide.
function cotizadorPendiente() {
  let resolver!: (r: ResultadoHub) => void;
  const cotizar = vi.fn(() => new Promise<ResultadoHub>((ok) => (resolver = ok)));
  const cotizador: CotizadorVehiculo = { cotizar };
  return { cotizador, cotizar, responder: (r: ResultadoHub) => resolver(r) };
}

describe("consultarCotizacion (disparo único, D-2)", () => {
  it("consulta y devuelve lo que responde el cotizador", async () => {
    const v = vehiculo();
    const cotizar = vi.fn().mockResolvedValue(OK);
    expect(await consultarCotizacion(v, { cotizar })).toEqual(OK);
    expect(cotizar).toHaveBeenCalledWith(v);
  });

  it("un doble montaje (dos disparos seguidos) consulta una sola vez", async () => {
    const v = vehiculo();
    const { cotizador, cotizar, responder } = cotizadorPendiente();

    const primero = consultarCotizacion(v, cotizador);
    const segundo = consultarCotizacion(v, cotizador);
    responder(OK);

    expect(await segundo).toBeNull();
    expect(await primero).toEqual(OK);
    expect(cotizar).toHaveBeenCalledTimes(1);
  });

  it("dos vehículos distintos se consultan por separado", async () => {
    const cotizar = vi.fn().mockResolvedValue(OK);
    await Promise.all([consultarCotizacion(vehiculo(), { cotizar }), consultarCotizacion(vehiculo(), { cotizar })]);
    expect(cotizar).toHaveBeenCalledTimes(2);
  });

  it("al terminar se puede reintentar el mismo vehículo", async () => {
    const v = vehiculo();
    const cotizar = vi.fn().mockResolvedValue(OK);
    await consultarCotizacion(v, { cotizar });
    await consultarCotizacion(v, { cotizar });
    expect(cotizar).toHaveBeenCalledTimes(2);
  });

  it("si el cotizador lanza, libera el vehículo y deja pasar el error", async () => {
    const v = vehiculo();
    const cotizar = vi.fn().mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(OK);
    await expect(consultarCotizacion(v, { cotizar })).rejects.toThrow("boom");
    expect(await consultarCotizacion(v, { cotizar })).toEqual(OK);
  });
});
