'use strict';

const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/environment');

/**
 * JWT HS256 con el identificador de la cuenta, el correo y el vencimiento
 * (exp). Es el mismo tipo de token para correo, Google y Facebook.
 */
function firmarToken({ id, correo }) {
  return jwt.sign({ id, correo }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: JWT_EXPIRES_IN,
  });
}

/** Lanza error si el token es falso o venció */
function verificarToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
}

function extraerTokenDeCabecera(cabecera) {
  if (typeof cabecera !== 'string') return null;
  const [tipo, token] = cabecera.split(' ');
  return tipo === 'Bearer' && token ? token : null;
}

module.exports = { firmarToken, verificarToken, extraerTokenDeCabecera };
