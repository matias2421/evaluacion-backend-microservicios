'use strict';

const { reglas, asignarCampos } = require('../utils/validacion');

/** Modelo de dominio: perfil de una persona en una red social */
class PerfilSocial {
  static CAMPOS = ['redSocialId', 'usuarioId', 'urlPerfil'];

  #redSocialId;
  #usuarioId;
  #urlPerfil;
  #redSocial = null; // { id, nombre, url } cuando viene de una consulta

  constructor(datos = {}) {
    asignarCampos(this, datos, PerfilSocial.CAMPOS);
  }

  static desdeFila(fila) {
    const perfil = new PerfilSocial({
      redSocialId: fila.red_social_id,
      usuarioId: fila.usuario_id,
      urlPerfil: fila.url_perfil,
    });
    if (fila.red_nombre) {
      perfil.#redSocial = { id: fila.red_social_id, nombre: fila.red_nombre, url: fila.red_url };
    }
    return perfil;
  }

  get redSocialId() { return this.#redSocialId; }
  get usuarioId() { return this.#usuarioId; }
  get urlPerfil() { return this.#urlPerfil; }

  set redSocialId(v) { this.#redSocialId = reglas.enteroPositivo('redSocialId', v); }
  set usuarioId(v) { this.#usuarioId = reglas.enteroPositivo('usuarioId', v); }
  set urlPerfil(v) { this.#urlPerfil = reglas.url('urlPerfil', v, { max: 255 }); }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      urlPerfil: this.#urlPerfil,
      redSocial: this.#redSocial,
    };
  }
}

module.exports = PerfilSocial;
