import { describe, expect, it } from "vitest";

import { estadoInicial, reducirCotizacion, rutaDeRedireccion, type ClienteCotizacion } from "./estado";
import type { ResultadoHub } from "./hub";
import type { VehiculoCotizacion } from "./vehiculo";

const CLIENTE: ClienteCotizacion = {
  id: "c1",
  nombre: "Andrés Molina",
  tipoDocumento: "DNI",
  numeroDocumento: "30123456",
  email: "andres.molina@ejemplo.com",
  telefono: "+54 9 341 555 0101",
};

describe("estado de la cotización en curso", () => {
  it("arranca sin ramo ni cliente", () => {
    expect(estadoInicial).toEqual({ ramo: null, cliente: null, vehiculo: null });
  });

  it("elegir un ramo empieza una cotización de cero (descarta el cliente)", () => {
    const conCliente = reducirCotizacion({ ramo: "automotor", cliente: null, vehiculo: null }, { tipo: "elegirCliente", cliente: CLIENTE });
    const nuevo = reducirCotizacion(conCliente, { tipo: "elegirRamo", ramo: "automotor" });
    expect(nuevo).toEqual({ ramo: "automotor", cliente: null, vehiculo: null });
  });

  it("elegir un cliente lo asocia a la cotización sin tocar el ramo", () => {
    const e = reducirCotizacion({ ramo: "automotor", cliente: null, vehiculo: null }, { tipo: "elegirCliente", cliente: CLIENTE });
    expect(e).toEqual({ ramo: "automotor", cliente: CLIENTE, vehiculo: null });
  });

  it("descartar deja la cotización vacía (RN-5)", () => {
    const e = reducirCotizacion({ ramo: "automotor", cliente: CLIENTE, vehiculo: null }, { tipo: "descartar" });
    expect(e).toEqual(estadoInicial);
  });

  it("un cliente existente puede no tener email ni teléfono (RN-10)", () => {
    const sinContacto: ClienteCotizacion = { id: "c2", nombre: "Sofía Ruiz", tipoDocumento: "DNI", numeroDocumento: "28111222" };
    const e = reducirCotizacion({ ramo: "automotor", cliente: null, vehiculo: null }, { tipo: "elegirCliente", cliente: sinContacto });
    expect(e.cliente).toEqual(sinContacto);
  });
});

describe("rutaDeRedireccion", () => {
  it("sin ramo, cualquier pantalla de /cotizar/... vuelve a /cotizar (CA-19)", () => {
    expect(rutaDeRedireccion("/cotizar/asegurado", null)).toBe("/cotizar");
    expect(rutaDeRedireccion("/cotizar/asegurado/nuevo", null)).toBe("/cotizar");
    expect(rutaDeRedireccion("/cotizar/resultado", null)).toBe("/cotizar");
  });

  it("la pantalla de ramos no redirige aunque no haya ramo", () => {
    expect(rutaDeRedireccion("/cotizar", null)).toBeNull();
    expect(rutaDeRedireccion("/cotizar/", null)).toBeNull();
  });

  it("con ramo elegido no redirige", () => {
    expect(rutaDeRedireccion("/cotizar/asegurado", "automotor")).toBeNull();
  });

  it("no toca rutas ajenas al flujo ni prefijos parecidos", () => {
    expect(rutaDeRedireccion("/cotizarx/asegurado", null)).toBeNull();
    expect(rutaDeRedireccion("/pendientes", null)).toBeNull();
  });
});

describe("quitarCliente", () => {
  it("saca al cliente y conserva el ramo", () => {
    const e = reducirCotizacion({ ramo: "automotor", cliente: CLIENTE, vehiculo: null }, { tipo: "quitarCliente" });
    expect(e).toEqual({ ramo: "automotor", cliente: null, vehiculo: null });
  });
});

const VEHICULO: VehiculoCotizacion = {
  patente: "AA111AA",
  marca: "Toyota",
  modelo: "Corolla",
  anio: 2020,
  codigoPostal: "1425",
  localidad: "Tandil",
  uso: "particular",
  gnc: false,
  ceroKm: false,
  sumaAsegurada: 1500000,
};

describe("vehículo de la cotización (ERP-101, CA-9, CA-11, CA-14, CA-17)", () => {
  const conVehiculo = { ramo: "automotor" as const, cliente: CLIENTE, vehiculo: VEHICULO };

  it("cargar el vehículo lo guarda y conserva ramo y cliente", () => {
    const e = reducirCotizacion({ ramo: "automotor", cliente: CLIENTE, vehiculo: null }, { tipo: "cargarVehiculo", vehiculo: VEHICULO });
    expect(e).toEqual(conVehiculo);
  });

  it("quitar el vehículo conserva ramo y cliente", () => {
    expect(reducirCotizacion(conVehiculo, { tipo: "quitarVehiculo" })).toEqual({ ramo: "automotor", cliente: CLIENTE, vehiculo: null });
  });

  it("elegir otro cliente borra el vehículo", () => {
    const otro = { ...CLIENTE, id: "c2", nombre: "Lucía Paz" };
    expect(reducirCotizacion(conVehiculo, { tipo: "elegirCliente", cliente: otro })).toEqual({ ramo: "automotor", cliente: otro, vehiculo: null });
  });

  it("sacar el cliente borra el vehículo", () => {
    expect(reducirCotizacion(conVehiculo, { tipo: "quitarCliente" })).toEqual({ ramo: "automotor", cliente: null, vehiculo: null });
  });

  it("elegir un ramo empieza de cero y borra el vehículo", () => {
    expect(reducirCotizacion(conVehiculo, { tipo: "elegirRamo", ramo: "automotor" })).toEqual({ ramo: "automotor", cliente: null, vehiculo: null });
  });

  it("descartar la cotización borra el vehículo", () => {
    expect(reducirCotizacion(conVehiculo, { tipo: "descartar" })).toEqual(estadoInicial);
  });
});

describe("resultado de la cotización (ERP-330, D-6)", () => {
  const conVehiculo = { ramo: "automotor" as const, cliente: CLIENTE, vehiculo: VEHICULO };
  const OK: ResultadoHub = {
    tipo: "ok",
    planes: [
      {
        proveedorId: "prov_mercantil_andina",
        prima: 21480,
        moneda: "ARS",
        cobertura: "Responsabilidad civil",
        vigenciaDesde: "2026-12-10",
        vigenciaHasta: "2027-01-10",
        estimado: false,
      },
    ],
  };
  const conResultado = { ...conVehiculo, resultado: OK };

  it("arranca sin resultado", () => {
    expect(estadoInicial.resultado).toBeUndefined();
  });

  it("guardar el resultado lo asocia al vehículo consultado y conserva el resto", () => {
    const e = reducirCotizacion(conVehiculo, { tipo: "guardarResultado", para: VEHICULO, resultado: OK });
    expect(e).toEqual(conResultado);
  });

  it("guarda también las fallas de la consulta", () => {
    for (const falla of [{ tipo: "timeout" }, { tipo: "sin_conexion" }, { tipo: "error_hub", status: 502 }] as ResultadoHub[]) {
      expect(reducirCotizacion(conVehiculo, { tipo: "guardarResultado", para: VEHICULO, resultado: falla }).resultado).toEqual(falla);
    }
  });

  it("un resultado que llega tarde para otro vehículo se ignora", () => {
    const otroVehiculo = { ...VEHICULO };
    const e = reducirCotizacion(conVehiculo, { tipo: "guardarResultado", para: otroVehiculo, resultado: OK });
    expect(e).toBe(conVehiculo);
  });

  it("un resultado que llega tarde sin vehículo cargado se ignora", () => {
    const sinVehiculo = { ramo: "automotor" as const, cliente: CLIENTE, vehiculo: null };
    const e = reducirCotizacion(sinVehiculo, { tipo: "guardarResultado", para: VEHICULO, resultado: OK });
    expect(e).toBe(sinVehiculo);
  });

  it("quitar el resultado conserva ramo, cliente y vehículo", () => {
    expect(reducirCotizacion(conResultado, { tipo: "quitarResultado" })).toEqual(conVehiculo);
  });

  it("cambiar ramo, cliente o vehículo descarta el resultado", () => {
    const otro = { ...CLIENTE, id: "c2", nombre: "Lucía Paz" };
    expect(reducirCotizacion(conResultado, { tipo: "elegirRamo", ramo: "automotor" }).resultado).toBeUndefined();
    expect(reducirCotizacion(conResultado, { tipo: "elegirCliente", cliente: otro }).resultado).toBeUndefined();
    expect(reducirCotizacion(conResultado, { tipo: "quitarCliente" }).resultado).toBeUndefined();
    expect(reducirCotizacion(conResultado, { tipo: "cargarVehiculo", vehiculo: { ...VEHICULO } }).resultado).toBeUndefined();
    expect(reducirCotizacion(conResultado, { tipo: "quitarVehiculo" })).toEqual({ ramo: "automotor", cliente: CLIENTE, vehiculo: null });
    expect(reducirCotizacion(conResultado, { tipo: "descartar" })).toEqual(estadoInicial);
  });

  it("cargar otro vehículo no deja pasar el resultado del anterior", () => {
    const e = reducirCotizacion(conResultado, { tipo: "cargarVehiculo", vehiculo: { ...VEHICULO, patente: "BB222BB" } });
    expect(e).toEqual({ ramo: "automotor", cliente: CLIENTE, vehiculo: { ...VEHICULO, patente: "BB222BB" } });
  });
});
