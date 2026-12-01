'use strict';

const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const LONGITUD_HASH = 64;

/**
 * Hash de contraseña con crypto.scrypt (lento a propósito) y una sal
 * aleatoria por contraseña. Formato guardado: scrypt$<sal>$<hash>
 * La contraseña nunca se guarda en texto plano.
 */
async function hashPassword(password) {
  const sal = crypto.randomBytes(16);
  const hash = await scrypt(password, sal, LONGITUD_HASH);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

async function verificarPassword(password, almacenado) {
  if (typeof almacenado !== 'string') return false;
  const [algoritmo, salHex, hashHex] = almacenado.split('$');
  if (algoritmo !== 'scrypt' || !salHex || !hashHex) return false;

  const esperado = Buffer.from(hashHex, 'hex');
  if (esperado.length === 0) return false;
  const calculado = await scrypt(password, Buffer.from(salHex, 'hex'), esperado.length);
  // Comparación en tiempo constante
  return crypto.timingSafeEqual(esperado, calculado);
}

// Hash de relleno: se usa cuando el correo no existe, para que la respuesta
// tarde lo mismo y no delate qué correos están registrados.
const HASH_DE_RELLENO = `scrypt$${'0'.repeat(32)}$${'0'.repeat(LONGITUD_HASH * 2)}`;

module.exports = { hashPassword, verificarPassword, HASH_DE_RELLENO };
