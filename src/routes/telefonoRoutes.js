'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** /api/telefonos. Todas las rutas exigen token. */
function crearRutasTelefonos(controlador) {
  const router = express.Router();
  router.use(autenticar);

  router.get('/', controlador.listar);
  router.get('/usuario/:usuarioId', controlador.listarPorUsuario);
  router.post('/', controlador.crear);
  router.put('/:id', controlador.actualizar);
  router.delete('/:id', controlador.eliminar);

  return router;
}

module.exports = crearRutasTelefonos;
