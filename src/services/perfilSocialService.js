'use strict';

const { sql } = require('../config/database');
const PerfilSocial = require('../models/PerfilSocial');
const { ErrorHttp } = require('../utils/errores');
const { soloCampos } = require('../utils/validacion');
const { exigirPersonaActiva, exigirReferenciaPersona } = require('./consultasComunes');

/** Perfiles sociales: clave compuesta (redSocialId, usuarioId) */
class PerfilSocialService {
  async listar() {
    const r = await sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil,
             rs.nombre AS red_nombre, rs.url AS red_url
      FROM personal_management.perfil_social ps
      JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      JOIN personal_management.usuario u ON u.id = ps.usuario_id
      WHERE u.estado = 1
      ORDER BY ps.usuario_id, rs.nombre
    `;
    return r.rows.map((f) => PerfilSocial.desdeFila(f).toJSON());
  }

  async listarPorUsuario(usuarioId) {
    await exigirPersonaActiva(usuarioId);
    const r = await sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil,
             rs.nombre AS red_nombre, rs.url AS red_url
      FROM personal_management.perfil_social ps
      JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      WHERE ps.usuario_id = ${usuarioId}
      ORDER BY rs.nombre
    `;
    return r.rows.map((f) => PerfilSocial.desdeFila(f).toJSON());
  }

  /** 409 si la persona ya tiene perfil en esa red */
  async crear(datos) {
    const p = new PerfilSocial(soloCampos(datos, PerfilSocial.CAMPOS));
    await exigirReferenciaPersona(p.usuarioId);

    const red = await sql`
      SELECT 1 FROM personal_management.red_social WHERE id = ${p.redSocialId}
    `;
    if (red.rowCount === 0) {
      throw new ErrorHttp(400, 'Datos inválidos', [
        { campo: 'redSocialId', mensaje: 'La red social no existe' },
      ]);
    }

    try {
      await sql`
        INSERT INTO personal_management.perfil_social
          (red_social_id, usuario_id, url_perfil)
        VALUES (${p.redSocialId}, ${p.usuarioId}, ${p.urlPerfil})
      `;
    } catch (err) {
      if (err.code === '23505') {
        throw new ErrorHttp(409, 'La persona ya tiene un perfil en esa red social', [
          { campo: 'redSocialId', mensaje: 'Perfil duplicado' },
        ]);
      }
      throw err;
    }
    return this.#obtener(p.redSocialId, p.usuarioId);
  }

  /** Solo cambia la dirección del perfil */
  async actualizar(redSocialId, usuarioId, datos) {
    const p = new PerfilSocial({ redSocialId, usuarioId, urlPerfil: datos?.urlPerfil });
    const r = await sql`
      UPDATE personal_management.perfil_social SET url_perfil = ${p.urlPerfil}
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id
    `;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'El perfil social no existe');
    return this.#obtener(redSocialId, usuarioId);
  }

  async eliminar(redSocialId, usuarioId) {
    const r = await sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id
    `;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'El perfil social no existe');
    return { mensaje: 'Perfil social eliminado', redSocialId, usuarioId };
  }

  async #obtener(redSocialId, usuarioId) {
    const r = await sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil,
             rs.nombre AS red_nombre, rs.url AS red_url
      FROM personal_management.perfil_social ps
      JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      WHERE ps.red_social_id = ${redSocialId} AND ps.usuario_id = ${usuarioId}
    `;
    return PerfilSocial.desdeFila(r.rows[0]).toJSON();
  }
}

module.exports = PerfilSocialService;
