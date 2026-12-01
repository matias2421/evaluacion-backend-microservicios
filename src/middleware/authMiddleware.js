'use strict';

const { verificarToken, extraerTokenDeCabecera } = require('../utils/token');
const { ErrorHttp } = require('../utils/errores');

/**
 * Exige un JWT válido en Authorization: Bearer <token>.
 * 401 si falta, si es falso o si venció.
 */
function autenticar(req, res, next) {
  const token = extraerTokenDeCabecera(req.headers.authorization);
  if (!token) {
    return next(new ErrorHttp(401, 'Falta el token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const payload = verificarToken(token);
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
