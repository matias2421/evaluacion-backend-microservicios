'use strict';

const { ErrorHttp } = require('../utils/errores');

const TIEMPO_LIMITE_MS = 10000;

/**
 * Patrón Strategy: interfaz común de un proveedor OAuth 2.0
 * (flujo Authorization Code). El service de OAuth trabaja con cualquier
 * proveedor a través de estos métodos, sin saber si es Google o Facebook:
 *
 *   urlAutorizacion(state)   -> a dónde redirigir a la persona
 *   obtenerIdentidad(code)   -> { proveedor, proveedorId, correo, nombre }
 *
 * Patrón Adapter: cada subclase implementa adaptarPerfil(), que convierte
 * la respuesta propia de su proveedor (Google entrega `sub`, Facebook
 * entrega `id`, etc.) al mismo formato de identidad.
 */
class ProveedorOAuth {
  constructor({ nombre, etiqueta, clientId, clientSecret, redirectUri }) {
    this.nombre = nombre;
    this.etiqueta = etiqueta;
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.redirectUri = redirectUri;
  }

  get configurado() {
    return Boolean(this.clientId && this.clientSecret);
  }

  /** @abstract */
  urlAutorizacion(_state) {
    throw new Error('urlAutorizacion() no implementado');
  }

  /** @abstract  Cambia el code por un access token */
  async intercambiarCodigo(_code) {
    throw new Error('intercambiarCodigo() no implementado');
  }

  /** @abstract  Pide el perfil al proveedor con el access token */
  async pedirPerfil(_accessToken) {
    throw new Error('pedirPerfil() no implementado');
  }

  /** @abstract  Adapter: perfil del proveedor -> identidad común */
  adaptarPerfil(_perfil) {
    throw new Error('adaptarPerfil() no implementado');
  }

  async obtenerIdentidad(code) {
    const accessToken = await this.intercambiarCodigo(code);
    const perfil = await this.pedirPerfil(accessToken);
    return this.adaptarPerfil(perfil);
  }

  /** fetch con tiempo límite; cualquier falla se traduce a 502 */
  async pedirJSON(url, opciones = {}) {
    let respuesta;
    try {
      respuesta = await fetch(url, {
        ...opciones,
        signal: AbortSignal.timeout(TIEMPO_LIMITE_MS),
      });
    } catch (err) {
      console.error(`[OAuth ${this.nombre}] Sin respuesta del proveedor:`, err.message);
      throw new ErrorHttp(502, `${this.etiqueta} no respondió. Intente de nuevo.`);
    }

    const cuerpo = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      const motivo = cuerpo.error_description || cuerpo.error?.message || cuerpo.error;
      console.error(`[OAuth ${this.nombre}] HTTP ${respuesta.status}:`, motivo);
      throw new ErrorHttp(502, `${this.etiqueta} rechazó la solicitud de ingreso.`);
    }
    return cuerpo;
  }
}

module.exports = ProveedorOAuth;
