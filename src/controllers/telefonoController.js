'use strict';

const { validarId } = require('../utils/validacion');

/** Controlador de teléfonos: solo HTTP, sin SQL */
class TelefonoController {
  constructor(telefonoService) {
    this.servicio = telefonoService;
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
      res.json(await this.servicio.actualizar(validarId(req.params.id), req.body));
    } catch (err) { next(err); }
  };

  eliminar = async (req, res, next) => {
    try {
      res.json(await this.servicio.eliminar(validarId(req.params.id)));
    } catch (err) { next(err); }
  };
}

module.exports = TelefonoController;
