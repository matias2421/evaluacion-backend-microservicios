'use strict';

const { sql } = require('../config/database');
const Telefono = require('../models/Telefono');
const { ErrorHttp } = require('../utils/errores');
const { soloCampos } = require('../utils/validacion');
const {
  exigirPersonaActiva,
  exigirReferenciaPersona,
  exigirCamposParaActualizar,
} = require('./consultasComunes');

/** Teléfonos de las personas */
class TelefonoService {
  /** Teléfonos de personas activas */
  async listar() {
    const r = await sql`
      SELECT t.* FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE u.estado = 1 ORDER BY t.id
    `;
    return r.rows.map((f) => Telefono.desdeFila(f).toJSON());
  }

  async listarPorUsuario(usuarioId) {
    await exigirPersonaActiva(usuarioId);
    const r = await sql`
      SELECT * FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} ORDER BY id
    `;
    return r.rows.map((f) => Telefono.desdeFila(f).toJSON());
  }

  async crear(datos) {
    const t = new Telefono(soloCampos(datos, Telefono.CAMPOS)); // valida
    await exigirReferenciaPersona(t.usuarioId);
    const r = await sql`
      INSERT INTO personal_management.telefono
        (numero_telefono, tipo_telefono, usuario_id, activo)
      VALUES (${t.numeroTelefono}, ${t.tipoTelefono}, ${t.usuarioId},
              ${t.activo ? 1 : 0})
      RETURNING *
    `;
    return Telefono.desdeFila(r.rows[0]).toJSON();
  }

  async actualizar(id, datos) {
    const cambios = soloCampos(datos, Telefono.CAMPOS);
    exigirCamposParaActualizar(cambios);
    const actual = await this.#buscar(id);
    const t = new Telefono({ ...actual.datosEditables(), ...cambios });
    if (t.usuarioId !== actual.usuarioId) await exigirReferenciaPersona(t.usuarioId);

    const r = await sql`
      UPDATE personal_management.telefono
      SET numero_telefono = ${t.numeroTelefono}, tipo_telefono = ${t.tipoTelefono},
          usuario_id = ${t.usuarioId}, activo = ${t.activo ? 1 : 0},
          fecha_actualizacion = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return Telefono.desdeFila(r.rows[0]).toJSON();
  }

  async eliminar(id) {
    const r = await sql`
      DELETE FROM personal_management.telefono WHERE id = ${id} RETURNING id
    `;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'El teléfono no existe');
    return { mensaje: 'Teléfono eliminado', id };
  }

  async #buscar(id) {
    const r = await sql`SELECT * FROM personal_management.telefono WHERE id = ${id}`;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'El teléfono no existe');
    return Telefono.desdeFila(r.rows[0]);
  }
}

module.exports = TelefonoService;
