'use strict';

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/environment');
const { ErrorHttp } = require('../utils/errores');

/**
 * Verifica por sí mismo el JWT de srv-autenticacion (mismo JWT_SECRET).
 * 401 si falta, si es falso o si venció. Guarda el token para reenviarlo
 * a srv-gestion.
 */
function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(new ErrorHttp(401, 'Falta el token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (!Number.isInteger(payload.id)) throw new Error('payload sin id');
    req.usuario = { id: payload.id, correo: payload.correo };
    req.token = token;
    next();
  } catch (err) {
    next(new ErrorHttp(
      401,
      err.name === 'TokenExpiredError' ? 'La sesión expiró' : 'Token inválido'
    ));
  }
}

module.exports = { autenticar };
