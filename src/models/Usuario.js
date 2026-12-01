'use strict';

const { reglas, asignarCampos, hoyColombia } = require('../utils/validacion');

/**
 * Modelo de dominio: persona registrada (tabla usuario).
 * Campos privados con setters que validan. La edad no se guarda ni se
 * recibe: se calcula con la fecha de nacimiento. El estado (borrado
 * lógico) tampoco se toma del cliente.
 */
class Usuario {
  static CAMPOS = [
    'primerNombre',
    'segundoNombre',
    'primerApellido',
    'segundoApellido',
    'fechaNacimiento',
    'ciudadDomicilio',
  ];

  #id = null;
  #primerNombre;
  #segundoNombre = null;
  #primerApellido;
  #segundoApellido = null;
  #fechaNacimiento;
  #ciudadDomicilio;
  #estado = 1;

  constructor(datos = {}) {
    asignarCampos(this, datos, Usuario.CAMPOS);
  }

  static desdeFila(fila) {
    const usuario = new Usuario({
      primerNombre: fila.primer_nombre,
      segundoNombre: fila.segundo_nombre,
      primerApellido: fila.primer_apellido,
      segundoApellido: fila.segundo_apellido,
      fechaNacimiento: fila.fecha_nacimiento,
      ciudadDomicilio: fila.ciudad_domicilio,
    });
    usuario.#id = fila.id;
    usuario.#estado = fila.estado;
    return usuario;
  }

  get id() { return this.#id; }
  get primerNombre() { return this.#primerNombre; }
  get segundoNombre() { return this.#segundoNombre; }
  get primerApellido() { return this.#primerApellido; }
  get segundoApellido() { return this.#segundoApellido; }
  get fechaNacimiento() { return this.#fechaNacimiento; }
  get ciudadDomicilio() { return this.#ciudadDomicilio; }
  get estado() { return this.#estado; }

  get nombreCompleto() {
    return [this.#primerNombre, this.#segundoNombre, this.#primerApellido, this.#segundoApellido]
      .filter(Boolean)
      .join(' ');
  }

  /** Edad cumplida hoy (hora de Colombia) */
  get edad() {
    const [a, m, d] = this.#fechaNacimiento.split('-').map(Number);
    const [ha, hm, hd] = hoyColombia().split('-').map(Number);
    let edad = ha - a;
    if (hm < m || (hm === m && hd < d)) edad -= 1;
    return edad;
  }

  set primerNombre(v) { this.#primerNombre = reglas.texto('primerNombre', v, { max: 100 }); }
  set segundoNombre(v) {
    this.#segundoNombre = reglas.texto('segundoNombre', v, { obligatorio: false, max: 100 });
  }
  set primerApellido(v) { this.#primerApellido = reglas.texto('primerApellido', v, { max: 100 }); }
  set segundoApellido(v) {
    this.#segundoApellido = reglas.texto('segundoApellido', v, { obligatorio: false, max: 100 });
  }
  set fechaNacimiento(v) { this.#fechaNacimiento = reglas.fecha('fechaNacimiento', v); }
  set ciudadDomicilio(v) { this.#ciudadDomicilio = reglas.texto('ciudadDomicilio', v, { max: 100 }); }

  /** Valores editables, para combinarlos con una actualización parcial */
  datosEditables() {
    return Object.fromEntries(Usuario.CAMPOS.map((c) => [c, this[c]]));
  }

  toJSON() {
    return {
      id: this.#id,
      primerNombre: this.#primerNombre,
      segundoNombre: this.#segundoNombre,
      primerApellido: this.#primerApellido,
      segundoApellido: this.#segundoApellido,
      nombreCompleto: this.nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudadDomicilio: this.#ciudadDomicilio,
      estado: this.#estado,
    };
  }
}

module.exports = Usuario;
