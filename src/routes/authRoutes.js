'use strict';

const express = require('express');
const { autenticar } = require('../middleware/authMiddleware');

/** Rutas de /api/auth. Recibe el controlador ya armado (ver index.js). */
function crearRutasAuth(controlador) {
  const router = express.Router();

  // Ingreso por correo
  // GET /registro muestra el formulario de prueba; POST hace el registro
  router.get('/registro', controlador.paginaRegistro);
  router.post('/registro', controlador.registro);
  router.post('/verificar', controlador.verificarCodigo);
  router.get('/verificar', controlador.verificarEnlace);
  router.post('/reenviar-verificacion', controlador.reenviarVerificacion);
  router.post('/login', controlador.login);

  // OAuth 2.0 (Authorization Code)
  router.get('/google', controlador.iniciarOAuth('google'));
  router.get('/google/callback', controlador.callbackOAuth('google'));
  router.get('/facebook', controlador.iniciarOAuth('facebook'));
  router.get('/facebook/callback', controlador.callbackOAuth('facebook'));
  router.post('/oauth/token', controlador.oauthToken);
  router.get('/oauth/resultado', controlador.oauthResultado);
  router.get('/oauth/volver', controlador.paginaVolver);

  // Sesión
  router.get('/perfil', autenticar, controlador.perfil);

  return router;
}

module.exports = crearRutasAuth;
