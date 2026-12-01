'use strict';

const { sql } = require('../config/database');
const { ErrorHttp } = require('../utils/errores');

/** ¿Existe la persona y está activa (no borrada)? */
async function personaActiva(usuarioId) {
  const r = await sql`
    SELECT 1 FROM personal_management.usuario
    WHERE id = ${usuarioId} AND estado = 1
  `;
  return r.rowCount > 0;
}

/** 404 para rutas como /usuario/:usuarioId */
async function exigirPersonaActiva(usuarioId) {
  if (!(await personaActiva(usuarioId))) {
    throw new ErrorHttp(404, 'La persona no existe o fue eliminada');
  }
}

/** 400 cuando el cuerpo hace referencia a una persona inexistente */
async function exigirReferenciaPersona(usuarioId) {
  if (!(await personaActiva(usuarioId))) {
    throw new ErrorHttp(400, 'Datos inválidos', [
      { campo: 'usuarioId', mensaje: 'La persona no existe o fue eliminada' },
    ]);
  }
}

function exigirCamposParaActualizar(datos) {
  if (Object.keys(datos).length === 0) {
    throw new ErrorHttp(400, 'Datos inválidos', [
      { campo: 'cuerpo', mensaje: 'No se envió ningún campo para actualizar' },
    ]);
  }
}

module.exports = {
  personaActiva,
  exigirPersonaActiva,
  exigirReferenciaPersona,
  exigirCamposParaActualizar,
};
