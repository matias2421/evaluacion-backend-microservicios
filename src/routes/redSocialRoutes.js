'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** /api/redes-sociales. Todas las rutas exigen token. */
function crearRutasRedes(controlador) {
  const router = express.Router();
  router.use(autenticar);

  router.get('/', controlador.listar);
  router.post('/', controlador.crear);
  router.put('/:id', controlador.actualizar);
  router.delete('/:id', controlador.eliminar);

  return router;
}

module.exports = crearRutasRedes;
