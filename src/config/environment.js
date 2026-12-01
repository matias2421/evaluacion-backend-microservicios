'use strict';

/** Configuración del servicio de gestión de personal (validada al arrancar) */

const OBLIGATORIAS = ['JWT_SECRET', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];

const faltantes = OBLIGATORIAS.filter((clave) => !process.env[clave]?.trim());
if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  process.exit(1);
}

function listaOrigenes(valor) {
  if (!valor || valor.trim() === '*') return '*';
  return valor.split(',').map((o) => o.trim()).filter(Boolean);
}

module.exports = Object.freeze({
  PORT: parseInt(process.env.PORT, 10) || 3000,
  JWT_SECRET: process.env.JWT_SECRET,
  DB: Object.freeze({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  }),
  CORS_ORIGIN: listaOrigenes(process.env.CORS_ORIGIN),
});
