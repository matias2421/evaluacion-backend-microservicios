'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** /api/usuarios (personas). Todas las rutas exigen token. */
function crearRutasUsuarios(controlador) {
  const router = express.Router();
  router.use(autenticar);

  router.get('/', controlador.listar);
  // Antes de /:id para que "completo" no se tome como identificador
  router.get('/completo', controlador.listarConDetalle);
  router.get('/:id', controlador.obtener);
  router.post('/', controlador.crear);
  router.put('/:id', controlador.actualizar);
  router.delete('/:id', controlador.eliminar);

  return router;
}

module.exports = crearRutasUsuarios;
