'use strict';

const { reglas, asignarCampos } = require('../utils/validacion');

/** Modelo de dominio: red social del catálogo */
class RedSocial {
  static CAMPOS = ['nombre', 'url'];

  #id = null;
  #nombre;
  #url;

  constructor(datos = {}) {
    asignarCampos(this, datos, RedSocial.CAMPOS);
  }

  static desdeFila(fila) {
    const red = new RedSocial({ nombre: fila.nombre, url: fila.url });
    red.#id = fila.id;
    return red;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get url() { return this.#url; }

  set nombre(v) { this.#nombre = reglas.texto('nombre', v, { max: 100 }); }
  set url(v) { this.#url = reglas.url('url', v, { max: 255 }); }

  datosEditables() {
    return { nombre: this.#nombre, url: this.#url };
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre, url: this.#url };
  }
}

module.exports = RedSocial;
