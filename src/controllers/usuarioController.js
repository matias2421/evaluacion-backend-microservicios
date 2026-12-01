'use strict';

const { validarId } = require('../utils/validacion');

/** Controlador de personas: solo HTTP, sin SQL */
class UsuarioController {
  constructor(usuarioService) {
    this.servicio = usuarioService;
  }

  listar = async (req, res, next) => {
    try {
      res.json(await this.servicio.listar());
    } catch (err) { next(err); }
  };

  listarConDetalle = async (req, res, next) => {
    try {
      res.json(await this.servicio.listarConDetalle());
    } catch (err) { next(err); }
  };

  obtener = async (req, res, next) => {
    try {
      res.json(await this.servicio.obtenerPorId(validarId(req.params.id)));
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

module.exports = UsuarioController;
