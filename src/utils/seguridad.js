'use strict';

const crypto = require('crypto');
const { JWT_SECRET } = require('../config/environment');

/** Código numérico de 6 dígitos con un generador criptográfico */
function generarCodigoNumerico() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

/** Valor aleatorio en hexadecimal (32 bytes = 64 caracteres) */
function generarTokenAleatorio() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash (HMAC-SHA256 con el secreto del servidor) de códigos, enlaces,
 * state y códigos de un solo uso. En la base solo se guarda este hash:
 * quien lea la tabla no puede usar los valores.
 */
function hashSecreto(valor) {
  return crypto.createHmac('sha256', JWT_SECRET).update(String(valor)).digest('hex');
}

function igualesEnTiempoConstante(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  generarCodigoNumerico,
  generarTokenAleatorio,
  hashSecreto,
  igualesEnTiempoConstante,
};
