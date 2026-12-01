'use strict';

const { validarId } = require('../utils/validacion');
const { ErrorValidacion } = require('../utils/errores');

/** Controlador de perfiles sociales: solo HTTP, sin SQL */
class PerfilSocialController {
  constructor(perfilSocialService) {
    this.servicio = perfilSocialService;
  }

  listar = async (req, res, next) => {
    try {
      res.json(await this.servicio.listar());
    } catch (err) { next(err); }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      res.json(await this.servicio.listarPorUsuario(validarId(req.params.usuarioId, 'usuarioId')));
    } catch (err) { next(err); }
  };

  crear = async (req, res, next) => {
    try {
      res.status(201).json(await this.servicio.crear(req.body));
    } catch (err) { next(err); }
  };

  actualizar = async (req, res, next) => {
    try {
      const { redSocialId, usuarioId } = this.#ids(req.params);
      res.json(await this.servicio.actualizar(redSocialId, usuarioId, req.body));
    } catch (err) { next(err); }
  };

  eliminar = async (req, res, next) => {
    try {
      const { redSocialId, usuarioId } = this.#ids(req.params);
      res.json(await this.servicio.eliminar(redSocialId, usuarioId));
    } catch (err) { next(err); }
  };

  /** Valida los dos identificadores y reporta ambos si fallan */
  #ids(params) {
    const detalles = [];
    const ids = {};
    for (const campo of ['redSocialId', 'usuarioId']) {
      try {
        ids[campo] = validarId(params[campo], campo);
      } catch (err) {
        detalles.push(...err.detalles);
      }
    }
    if (detalles.length > 0) throw new ErrorValidacion(detalles);
    return ids;
  }
}

module.exports = PerfilSocialController;
