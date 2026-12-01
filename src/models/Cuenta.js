'use strict';

const { ErrorValidacion } = require('../utils/errores');
const { REGEX_CORREO } = require('../utils/validators');

/**
 * Modelo de dominio: cuenta de acceso (quien inicia sesión).
 * Campos privados (#) con getters y setters que validan. El hash de la
 * contraseña nunca sale del modelo: toJSON() solo expone datos seguros.
 */
class Cuenta {
  #id = null;
  #correo;
  #nombre;
  #passwordHash = null;
  #verificado = false;
  #activa = true;
  #proveedores = [];
  #fechaCreacion = null;

  constructor({ correo, nombre }) {
    this.correo = correo;
    this.nombre = nombre;
  }

  /** Reconstruye la cuenta a partir de una fila de la base */
  static desdeFila(fila) {
    const cuenta = new Cuenta({ correo: fila.correo, nombre: fila.nombre });
    cuenta.#id = fila.id;
    cuenta.#passwordHash = fila.password_hash ?? null;
    cuenta.#verificado = fila.verificado === true;
    cuenta.#activa = fila.estado !== false;
    cuenta.#proveedores = Array.isArray(fila.proveedores) ? fila.proveedores : [];
    cuenta.#fechaCreacion = fila.fecha_creacion ?? null;
    return cuenta;
  }

  get id() { return this.#id; }
  get correo() { return this.#correo; }
  get nombre() { return this.#nombre; }
  get passwordHash() { return this.#passwordHash; }
  get verificado() { return this.#verificado; }
  get activa() { return this.#activa; }
  get tieneContrasena() { return Boolean(this.#passwordHash); }

  set correo(valor) {
    const correo = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
    if (!correo || correo.length > 255 || !REGEX_CORREO.test(correo)) {
      throw new ErrorValidacion([{ campo: 'correo', mensaje: 'Correo inválido' }]);
    }
    this.#correo = correo;
  }

  set nombre(valor) {
    const nombre = typeof valor === 'string' ? valor.trim() : '';
    if (!nombre || nombre.length > 255) {
      throw new ErrorValidacion([
        { campo: 'nombre', mensaje: 'El nombre es obligatorio (máx. 255 caracteres)' },
      ]);
    }
    this.#nombre = nombre;
  }

  set passwordHash(valor) {
    if (valor !== null && !/^scrypt\$/.test(valor)) {
      throw new Error('passwordHash debe ser un hash scrypt o null');
    }
    this.#passwordHash = valor;
  }

  /** Datos seguros para responder: sin hash ni códigos */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificado: this.#verificado,
      metodos: [
        ...(this.tieneContrasena ? ['correo'] : []),
        ...this.#proveedores,
      ],
      fechaCreacion: this.#fechaCreacion,
    };
  }
}

module.exports = Cuenta;
