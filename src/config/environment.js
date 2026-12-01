'use strict';

/** Configuración del servicio de reportes (validada al arrancar) */

const OBLIGATORIAS = ['JWT_SECRET', 'GESTION_URL'];

const faltantes = OBLIGATORIAS.filter((clave) => !process.env[clave]?.trim());
if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  process.exit(1);
}

const GESTION_URL = process.env.GESTION_URL.trim().replace(/\/+$/, '');
try {
  const { protocol } = new URL(GESTION_URL);
  if (!['http:', 'https:'].includes(protocol)) throw new Error();
} catch {
  console.error('GESTION_URL no es una dirección http(s) válida');
  process.exit(1);
}

function entero(nombre, porDefecto, minimo) {
  const valor = parseInt(process.env[nombre], 10);
  return Number.isInteger(valor) && valor >= minimo ? valor : porDefecto;
}

function listaOrigenes(valor) {
  if (!valor || valor.trim() === '*') return '*';
  return valor.split(',').map((o) => o.trim()).filter(Boolean);
}

module.exports = Object.freeze({
  PORT: parseInt(process.env.PORT, 10) || 3002,
  JWT_SECRET: process.env.JWT_SECRET,
  GESTION_URL,
  GESTION_TIMEOUT_MS: entero('GESTION_TIMEOUT_MS', 30000, 1000),
  GESTION_REINTENTOS: entero('GESTION_REINTENTOS', 2, 0),
  CORS_ORIGIN: listaOrigenes(process.env.CORS_ORIGIN),
});
