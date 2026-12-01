'use strict';

/**
 * Manejador centralizado de errores: { "error": "mensaje", "detalles": [] }.
 * Nunca se envía un PDF a medias: si algo falla, la respuesta es JSON.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const responder = (status, error, detalles = []) =>
    res.status(status).json({ error, detalles });

  if (err.type === 'entity.parse.failed') {
    return responder(400, 'El cuerpo de la petición no es un JSON válido');
  }
  if (err.type === 'entity.too.large') {
    return responder(413, 'El cuerpo de la petición es demasiado grande');
  }
  if (Number.isInteger(err.statusCode)) {
    if (err.statusCode >= 500) console.error(`[ERROR ${err.statusCode}]`, err.message);
    return responder(err.statusCode, err.message, err.detalles || []);
  }

  console.error('[ERROR 500]', err);
  return responder(500, 'Error interno del servidor');
}

module.exports = errorHandler;
