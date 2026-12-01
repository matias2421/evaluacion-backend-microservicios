'use strict';

/**
 * Patrón Observer.
 *
 * El servicio de autenticación PUBLICA lo que pasa ("se pidió una
 * verificación de correo") sin saber quién reacciona. Los SUSCRIPTORES
 * (enviar el correo con EmailJS, dejar registro en el log) se conectan en
 * eventos/suscriptores.js. Agregar una reacción nueva no obliga a tocar el
 * service.
 *
 * publicar() espera a todos los suscriptores y devuelve sus resultados; si
 * uno falla, los demás siguen y el error queda en su resultado.
 */
class BusEventos {
  #suscriptores = new Map();

  suscribir(evento, manejador) {
    if (!this.#suscriptores.has(evento)) this.#suscriptores.set(evento, []);
    this.#suscriptores.get(evento).push(manejador);
    return () => this.desuscribir(evento, manejador);
  }

  desuscribir(evento, manejador) {
    const lista = this.#suscriptores.get(evento) || [];
    this.#suscriptores.set(evento, lista.filter((m) => m !== manejador));
  }

  async publicar(evento, datos) {
    const manejadores = this.#suscriptores.get(evento) || [];
    const resultados = await Promise.allSettled(manejadores.map((m) => m(datos)));
    return resultados.map((r) =>
      r.status === 'fulfilled'
        ? r.value
        : { exito: false, error: r.reason?.message || String(r.reason) }
    );
  }
}

const EVENTOS = Object.freeze({
  VERIFICACION_SOLICITADA: 'verificacion.solicitada',
  CUENTA_VERIFICADA: 'cuenta.verificada',
  INGRESO_EXITOSO: 'ingreso.exitoso',
});

// Una sola instancia compartida por todo el servicio
const bus = new BusEventos();

module.exports = { bus, EVENTOS, BusEventos };
