'use strict';

/**
 * Manejador centralizado de errores. Traduce cualquier error al formato
 * { "error": "mensaje", "detalles": [] } con el código HTTP adecuado.
 * El detalle técnico (traza, SQL) solo se escribe en el log del servidor.
 */

const CONEXION_CAIDA = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN',
  '57P01', '57P03', '08000', '08001', '08003', '08006', '53300',
]);

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const responder = (status, error, detalles = []) =>
    res.status(status).json({ error, detalles });

  // Cuerpo de la petición mal formado (express.json). Va primero: estos
  // errores traen statusCode y un mensaje interno en inglés.
  if (err.type === 'entity.parse.failed') {
    return responder(400, 'El cuerpo de la petición no es un JSON válido');
  }
  if (err.type === 'entity.too.large') {
    return responder(413, 'El cuerpo de la petición es demasiado grande');
  }

  // Errores lanzados a propósito por services, modelos y middleware
  if (Number.isInteger(err.statusCode)) {
    if (err.statusCode >= 500) console.error(`[ERROR ${err.statusCode}]`, err.message);
    return responder(err.statusCode, err.message, err.detalles || []);
  }

  // Errores de PostgreSQL
  switch (err.code) {
    case '23505':
      return responder(409, 'El registro ya existe');
    case '23503':
      return req.method === 'DELETE'
        ? responder(409, 'No se puede eliminar: hay registros relacionados')
        : responder(400, 'Se hace referencia a un registro que no existe');
    case '23502':
    case '23514':
    case '22001':
    case '22007':
    case '22008':
    case '22P02':
      return responder(400, 'Datos inválidos para la base de datos');
    default:
      break;
  }

  if (CONEXION_CAIDA.has(err.code) || /timeout|terminated/i.test(err.message || '')) {
    console.error('[ERROR 503] Base de datos no disponible:', err.code, err.message);
    return responder(503, 'La base de datos no está disponible. Intente de nuevo.');
  }

  console.error('[ERROR 500]', err);
  return responder(500, 'Error interno del servidor');
}

module.exports = errorHandler;
