'use strict';

/**
 * Error con código HTTP. Lo lanzan los services y los modelos; el manejador
 * central (middleware/errorHandler.js) lo convierte en la respuesta
 * { "error": "mensaje", "detalles": [] }.
 */
class ErrorHttp extends Error {
  constructor(statusCode, mensaje, detalles = []) {
    super(mensaje);
    this.name = 'ErrorHttp';
    this.statusCode = statusCode;
    this.detalles = detalles;
  }
}

/** 400 con la lista de campos que fallaron: [{ campo, mensaje }] */
class ErrorValidacion extends ErrorHttp {
  constructor(detalles) {
    super(400, 'Datos inválidos', detalles);
    this.name = 'ErrorValidacion';
  }
}

module.exports = { ErrorHttp, ErrorValidacion };
