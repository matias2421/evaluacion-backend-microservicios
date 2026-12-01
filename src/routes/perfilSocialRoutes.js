'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** /api/perfiles-sociales. Todas las rutas exigen token. */
function crearRutasPerfiles(controlador) {
  const router = express.Router();
  router.use(autenticar);

  router.get('/', controlador.listar);
  router.get('/usuario/:usuarioId', controlador.listarPorUsuario);
  router.post('/', controlador.crear);
  router.put('/:redSocialId/:usuarioId', controlador.actualizar);
  router.delete('/:redSocialId/:usuarioId', controlador.eliminar);

  return router;
}

module.exports = crearRutasPerfiles;
