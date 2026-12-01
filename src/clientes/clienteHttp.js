'use strict';

/**
 * Patrón Decorator para las llamadas entre servicios.
 *
 * ClienteHttp hace la petición. Cada decorador envuelve a otro cliente,
 * expone el mismo método pedir(url, opciones) y le agrega UNA
 * responsabilidad: tiempo límite, reintentos o registro de tiempos. Se
 * combinan como capas sin modificar ClienteHttp:
 *
 *   new ConRegistroDeTiempos(new ConReintentos(new ConTiempoLimite(new ClienteHttp())))
 */

class ClienteHttp {
  pedir(url, opciones = {}) {
    return fetch(url, opciones);
  }
}

/** Base de los decoradores: por defecto delega en el cliente envuelto */
class DecoradorClienteHttp {
  constructor(cliente) {
    this.cliente = cliente;
  }

  pedir(url, opciones) {
    return this.cliente.pedir(url, opciones);
  }
}

/** Cancela la petición si tarda más de `ms` (lanza TimeoutError) */
class ConTiempoLimite extends DecoradorClienteHttp {
  constructor(cliente, ms) {
    super(cliente);
    this.ms = ms;
  }

  pedir(url, opciones = {}) {
    return this.cliente.pedir(url, { ...opciones, signal: AbortSignal.timeout(this.ms) });
  }
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const ESTADOS_TRANSITORIOS = new Set([502, 503, 504]);

/** Repite ante fallas de red o respuestas 502/503/504, con espera creciente */
class ConReintentos extends DecoradorClienteHttp {
  constructor(cliente, { reintentos, esperaInicialMs = 1000 }) {
    super(cliente);
    this.reintentos = reintentos;
    this.esperaInicialMs = esperaInicialMs;
  }

  async pedir(url, opciones) {
    for (let intento = 0; ; intento += 1) {
      const ultimo = intento >= this.reintentos;
      try {
        const respuesta = await this.cliente.pedir(url, opciones);
        if (!ESTADOS_TRANSITORIOS.has(respuesta.status) || ultimo) return respuesta;
        await respuesta.body?.cancel();
        console.warn(`[http] ${respuesta.status} desde ${new URL(url).host}; reintento ${intento + 1}/${this.reintentos}`);
      } catch (err) {
        if (ultimo) throw err;
        console.warn(`[http] ${err.name} hacia ${new URL(url).host}; reintento ${intento + 1}/${this.reintentos}`);
      }
      await esperar(this.esperaInicialMs * 2 ** intento);
    }
  }
}

/** Escribe en el log método, ruta, estado y duración (sin cabeceras) */
class ConRegistroDeTiempos extends DecoradorClienteHttp {
  async pedir(url, opciones = {}) {
    const inicio = performance.now();
    const ruta = new URL(url).pathname;
    const metodo = opciones.method || 'GET';
    try {
      const respuesta = await this.cliente.pedir(url, opciones);
      console.log(`[http] ${metodo} ${ruta} -> ${respuesta.status} (${Math.round(performance.now() - inicio)} ms)`);
      return respuesta;
    } catch (err) {
      console.warn(`[http] ${metodo} ${ruta} -> ${err.name} (${Math.round(performance.now() - inicio)} ms)`);
      throw err;
    }
  }
}

module.exports = {
  ClienteHttp,
  DecoradorClienteHttp,
  ConTiempoLimite,
  ConReintentos,
  ConRegistroDeTiempos,
};
