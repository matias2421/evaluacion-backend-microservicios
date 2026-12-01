'use strict';

const { sql } = require('../config/database');
const Usuario = require('../models/Usuario');
const Telefono = require('../models/Telefono');
const PerfilSocial = require('../models/PerfilSocial');
const { ErrorHttp } = require('../utils/errores');
const { soloCampos } = require('../utils/validacion');
const { exigirCamposParaActualizar } = require('./consultasComunes');

/** Personas: CRUD con borrado lógico (estado = 0) */
class UsuarioService {
  /** Solo personas activas */
  async listar() {
    const r = await sql`
      SELECT * FROM personal_management.usuario WHERE estado = 1 ORDER BY id
    `;
    return r.rows.map((fila) => Usuario.desdeFila(fila).toJSON());
  }

  /**
   * Todas las personas activas con sus teléfonos y perfiles, en tres
   * consultas (no una por persona). Lo usa el servicio de reportes.
   */
  async listarConDetalle() {
    const [personas, telefonos, perfiles] = await Promise.all([
      sql`SELECT * FROM personal_management.usuario WHERE estado = 1 ORDER BY id`,
      sql`
        SELECT t.* FROM personal_management.telefono t
        JOIN personal_management.usuario u ON u.id = t.usuario_id
        WHERE u.estado = 1 ORDER BY t.id
      `,
      sql`
        SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil,
               rs.nombre AS red_nombre, rs.url AS red_url
        FROM personal_management.perfil_social ps
        JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
        JOIN personal_management.usuario u ON u.id = ps.usuario_id
        WHERE u.estado = 1 ORDER BY rs.nombre
      `,
    ]);

    const agrupar = (filas, Modelo) => {
      const mapa = new Map();
      for (const fila of filas) {
        const lista = mapa.get(fila.usuario_id) || [];
        lista.push(Modelo.desdeFila(fila).toJSON());
        mapa.set(fila.usuario_id, lista);
      }
      return mapa;
    };
    const telefonosPorPersona = agrupar(telefonos.rows, Telefono);
    const perfilesPorPersona = agrupar(perfiles.rows, PerfilSocial);

    return personas.rows.map((fila) => ({
      ...Usuario.desdeFila(fila).toJSON(),
      telefonos: telefonosPorPersona.get(fila.id) || [],
      perfilesSociales: perfilesPorPersona.get(fila.id) || [],
    }));
  }

  /** Detalle con teléfonos y perfiles sociales */
  async obtenerPorId(id) {
    const usuario = await this.#buscarActiva(id);
    const [telefonos, perfiles] = await Promise.all([
      sql`
        SELECT * FROM personal_management.telefono
        WHERE usuario_id = ${id} ORDER BY id
      `,
      sql`
        SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil,
               rs.nombre AS red_nombre, rs.url AS red_url
        FROM personal_management.perfil_social ps
        JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
        WHERE ps.usuario_id = ${id} ORDER BY rs.nombre
      `,
    ]);
    return {
      ...usuario.toJSON(),
      telefonos: telefonos.rows.map((f) => Telefono.desdeFila(f).toJSON()),
      perfilesSociales: perfiles.rows.map((f) => PerfilSocial.desdeFila(f).toJSON()),
    };
  }

  async crear(datos) {
    const u = new Usuario(soloCampos(datos, Usuario.CAMPOS)); // valida
    const r = await sql`
      INSERT INTO personal_management.usuario
        (primer_nombre, segundo_nombre, primer_apellido, segundo_apellido,
         fecha_nacimiento, ciudad_domicilio)
      VALUES (${u.primerNombre}, ${u.segundoNombre}, ${u.primerApellido},
              ${u.segundoApellido}, ${u.fechaNacimiento}, ${u.ciudadDomicilio})
      RETURNING *
    `;
    return Usuario.desdeFila(r.rows[0]).toJSON();
  }

  /** Actualización parcial: los campos que no llegan conservan su valor */
  async actualizar(id, datos) {
    const cambios = soloCampos(datos, Usuario.CAMPOS);
    exigirCamposParaActualizar(cambios);
    const actual = await this.#buscarActiva(id);
    const u = new Usuario({ ...actual.datosEditables(), ...cambios });
    await sql`
      UPDATE personal_management.usuario
      SET primer_nombre = ${u.primerNombre}, segundo_nombre = ${u.segundoNombre},
          primer_apellido = ${u.primerApellido},
          segundo_apellido = ${u.segundoApellido},
          fecha_nacimiento = ${u.fechaNacimiento},
          ciudad_domicilio = ${u.ciudadDomicilio},
          fecha_actualizacion = NOW()
      WHERE id = ${id} AND estado = 1
    `;
    return this.obtenerPorId(id);
  }

  /** Borrado lógico */
  async eliminar(id) {
    const r = await sql`
      UPDATE personal_management.usuario
      SET estado = 0, fecha_actualizacion = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id
    `;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'La persona no existe o fue eliminada');
    return { mensaje: 'Persona eliminada (borrado lógico)', id };
  }

  async #buscarActiva(id) {
    const r = await sql`
      SELECT * FROM personal_management.usuario WHERE id = ${id} AND estado = 1
    `;
    if (r.rowCount === 0) throw new ErrorHttp(404, 'La persona no existe o fue eliminada');
    return Usuario.desdeFila(r.rows[0]);
  }
}

module.exports = UsuarioService;
