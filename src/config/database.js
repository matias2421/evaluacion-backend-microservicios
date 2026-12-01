'use strict';

const { Pool } = require('pg');
const { DB } = require('./environment');

/**
 * Patrón Singleton: un único pool de conexiones compartido por todo el
 * servicio. Se crea la primera vez que se pide y se reutiliza después,
 * para no abrir una conexión nueva por cada consulta.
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
    // Un cliente inactivo que se cae no debe tumbar el proceso
    pool.on('error', (err) => {
      console.error('[DB] Error en una conexión inactiva:', err.message);
    });
  }
  return pool;
}

/** Une las partes de la plantilla con $1, $2... (consulta con parámetros) */
function construirTexto(partes) {
  return partes.reduce((texto, parte, i) => `${texto}$${i}${parte}`);
}

/**
 * Consulta con parámetros usando una plantilla etiquetada:
 *   await sql`SELECT * FROM t WHERE id = ${id}`
 * Los valores NUNCA se concatenan: viajan aparte como parámetros.
 */
function sql(partes, ...valores) {
  return obtenerPool().query(construirTexto(partes), valores);
}

/**
 * Ejecuta varias consultas en una transacción. Si algo falla, se deshace todo.
 *   await transaccion(async (tx) => { await tx`...`; await tx`...`; });
 */
async function transaccion(trabajo) {
  const cliente = await obtenerPool().connect();
  const tx = (partes, ...valores) =>
    cliente.query(construirTexto(partes), valores);
  try {
    await cliente.query('BEGIN');
    const resultado = await trabajo(tx);
    await cliente.query('COMMIT');
    return resultado;
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}

module.exports = { sql, transaccion, obtenerPool };
