'use strict';

const {
  ClienteHttp,
  ConTiempoLimite,
  ConReintentos,
  ConRegistroDeTiempos,
} = require('./clienteHttp');
const { ErrorHttp } = require('../utils/errores');

/**
 * Cliente del servicio de gestión de personal. Pide los datos por HTTP(S)
 * reenviando el token de quien pidió el reporte; nunca toca la base.
 * Traduce cualquier falla a 502/503 con un mensaje claro.
 */
class ClienteGestion {
  constructor({ baseUrl, tiempoLimiteMs, reintentos, http }) {
    this.baseUrl = baseUrl;
    this.http = http || new ConRegistroDeTiempos(
      new ConReintentos(
        new ConTiempoLimite(new ClienteHttp(), tiempoLimiteMs),
        { reintentos }
      )
    );
  }

  /** Personas activas con teléfonos y perfiles: GET /api/usuarios/completo */
  async obtenerPersonasConDetalle(token) {
    let respuesta;
    try {
      respuesta = await this.http.pedir(`${this.baseUrl}/api/usuarios/completo`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
    } catch (err) {
      const porTiempo = err.name === 'TimeoutError' || err.name === 'AbortError';
      throw new ErrorHttp(
        503,
        porTiempo
          ? 'El servicio de gestión de personal no respondió a tiempo'
          : 'No se pudo conectar con el servicio de gestión de personal',
        [{ servicio: 'srv-gestion', motivo: porTiempo ? 'tiempo_agotado' : 'sin_conexion' }]
      );
    }

    if (respuesta.status === 401) {
      throw new ErrorHttp(502, 'El servicio de gestión de personal rechazó el token', [
        { servicio: 'srv-gestion', motivo: 'Revise que JWT_SECRET sea igual en los servicios' },
      ]);
    }
    if (!respuesta.ok) {
      throw new ErrorHttp(502, 'El servicio de gestión de personal respondió con un error', [
        { servicio: 'srv-gestion', motivo: `HTTP ${respuesta.status}` },
      ]);
    }

    let datos;
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }
    if (!Array.isArray(datos)) {
      throw new ErrorHttp(502, 'El servicio de gestión de personal entregó datos inválidos', [
        { servicio: 'srv-gestion', motivo: 'Se esperaba una lista de personas' },
      ]);
    }
    return datos;
  }
}

module.exports = ClienteGestion;
