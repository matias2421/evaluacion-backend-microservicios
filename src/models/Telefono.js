'use strict';

const { reglas, asignarCampos } = require('../utils/validacion');

const TIPOS = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

/** Modelo de dominio: teléfono de una persona */
class Telefono {
  static CAMPOS = ['numeroTelefono', 'tipoTelefono', 'usuarioId', 'activo'];
  static TIPOS = TIPOS;

  #id = null;
  #numeroTelefono;
  #tipoTelefono;
  #usuarioId;
  #activo = true;

  constructor(datos = {}) {
    asignarCampos(this, datos, Telefono.CAMPOS);
  }

  static desdeFila(fila) {
    const telefono = new Telefono({
      numeroTelefono: fila.numero_telefono,
      tipoTelefono: fila.tipo_telefono,
      usuarioId: fila.usuario_id,
      activo: fila.activo,
    });
    telefono.#id = fila.id;
    return telefono;
  }

  get id() { return this.#id; }
  get numeroTelefono() { return this.#numeroTelefono; }
  get tipoTelefono() { return this.#tipoTelefono; }
  get usuarioId() { return this.#usuarioId; }
  get activo() { return this.#activo; }

  set numeroTelefono(v) { this.#numeroTelefono = reglas.telefono('numeroTelefono', v); }
  set tipoTelefono(v) { this.#tipoTelefono = reglas.opcion('tipoTelefono', v, TIPOS); }
  set usuarioId(v) { this.#usuarioId = reglas.enteroPositivo('usuarioId', v); }
  set activo(v) { this.#activo = v === undefined ? true : reglas.booleano('activo', v); }

  datosEditables() {
    return Object.fromEntries(Telefono.CAMPOS.map((c) => [c, this[c]]));
  }

  toJSON() {
    return {
      id: this.#id,
      numeroTelefono: this.#numeroTelefono,
      tipoTelefono: this.#tipoTelefono,
      usuarioId: this.#usuarioId,
      activo: this.#activo,
    };
  }
}

module.exports = Telefono;
