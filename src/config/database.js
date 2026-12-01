'use strict';

const { Pool, types } = require('pg');
const { DB } = require('./environment');

// Las columnas DATE llegan como texto 'AAAA-MM-DD' (sin conversión a la
// zona horaria del servidor, que podía correr la fecha un día)
types.setTypeParser(1082, (valor) => valor);

/**
 * Patrón Singleton: un único pool de conexiones compartido por todo el
 * servicio, creado la primera vez que se necesita.
 */
let pool = null;

function obtenerPool() {
  if (!pool) {
    pool = new Pool({
      ...DB,
      ssl: { rejectUnauthorized: false },
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
    });
    pool.on('error', (err) => {
      console.error('[DB] Error en una conexión inactiva:', err.message);
    });
  }
  return pool;
}

function construirTexto(partes) {
  return partes.reduce((texto, parte, i) => `${texto}$${i}${parte}`);
}

/**
 * Consulta con parámetros mediante plantilla etiquetada:
 *   await sql`SELECT * FROM t WHERE id = ${id}`  ->  "... id = $1", [id]
 * Los valores nunca se concatenan al SQL.
 */
function sql(partes, ...valores) {
  return obtenerPool().query(construirTexto(partes), valores);
}

module.exports = { sql, obtenerPool };
