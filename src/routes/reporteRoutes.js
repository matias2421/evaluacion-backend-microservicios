'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** /api/reportes. Exige token. */
function crearRutasReportes(controlador) {
  const router = express.Router();
  router.use(autenticar);
  router.get('/personas', controlador.personas);
  return router;
}

module.exports = crearRutasReportes;
