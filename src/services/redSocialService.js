'use strict';

const { sql } = require('../config/database');
const RedSocial = require('../models/RedSocial');
const { ErrorHttp } = require('../utils/errores');
const { soloCampos } = require('../utils/validacion');
const { exigirCamposParaActualizar } = require('./consultasComunes');

/** Catálogo de redes sociales */
class RedSocialService {
  async listar() {
    const r = await sql`SELECT * FROM personal_management.red_social ORDER BY nombre`;
    return r.rows.map((f) => RedSocial.desdeFila(f).toJSON());
  }

  async crear(datos) {
    const red = new RedSocial(soloCampos(datos, RedSocial.CAMPOS));
    await this.#exigirNombreLibre(red.nombre, 0);
    const r = await sql`
      INSERT INTO personal_management.red_social (nombre, url)
      VALUES (${red.nombre}, ${red.url})
      RETURNING *
    `;
    return RedSocial.desdeFila(r.rows[0]).toJSON();
  }

  async actualizar(id, datos) {
    const cambios = soloCampos(datos, RedSocial.CAMPOS);
    exigirCamposParaActualizar(cambios);
    const actual = await this.#buscar(id);
    const red = new RedSocial({ ...actual.datosEditables(), ...cambios });
    await this.#exigirNombreLibre(red.nombre, id);
    const r = await sql`
      UPDATE personal_management.red_social
      SET nombre = ${red.nombre}, url = ${red.url}
      WHERE id = ${id}
      RETURNING *
    `;
    return RedSocial.desdeFila(r.rows[0]).toJSON();
  }

  /** 409 si la red tiene perfiles asociados */
  async eliminar(id) {
    await this.#buscar(id);
    const perfiles = await sql`
      SELECT COUNT(*)::int AS total FROM personal_management.perfil_social
      WHERE red_social_id = ${id}
    `;
    const { total } = perfiles.rows[0];
    if (total > 0) {
      throw new ErrorHttp(409, 'No se puede eliminar la red social: tiene perfiles asociados', [
        { campo: 'id', mensaje: `Perfiles asociados: ${total}` },
      ]);
    }
    await sql`DELETE FROM personal_management.red_social WHERE id = ${id}`;
    return { mensaje: 'Red social eliminada', id };
  }

  async #buscar(id) {
    const r = await sql`SELECT * FROM personal_management.red_social WHERE id = ${id}`;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'La red social no existe');
    return RedSocial.desdeFila(r.rows[0]);
  }

  /** Nombres únicos sin distinguir mayúsculas ("Facebook" = "facebook") */
  async #exigirNombreLibre(nombre, idActual) {
    const r = await sql`
      SELECT 1 FROM personal_management.red_social
      WHERE LOWER(nombre) = LOWER(${nombre}) AND id <> ${idActual}
    `;
    if (r.rowCount > 0) {
      throw new ErrorHttp(409, 'Ya existe una red social con ese nombre', [
        { campo: 'nombre', mensaje: 'Nombre repetido' },
      ]);
    }
  }
}

module.exports = RedSocialService;
