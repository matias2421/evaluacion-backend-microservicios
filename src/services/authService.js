'use strict';

const { sql, transaccion } = require('../config/database');
const { PUBLIC_URL } = require('../config/environment');
const Cuenta = require('../models/Cuenta');
const { hashPassword, verificarPassword, HASH_DE_RELLENO } = require('../utils/password');
const { firmarToken } = require('../utils/token');
const {
  generarCodigoNumerico,
  generarTokenAleatorio,
  hashSecreto,
  igualesEnTiempoConstante,
} = require('../utils/seguridad');
const { ErrorHttp } = require('../utils/errores');
const { bus, EVENTOS } = require('../eventos/busEventos');

const MAX_INTENTOS = 5;

/**
 * Lógica de negocio del ingreso por correo: registro, verificación del
 * correo (código o enlace), reenvío, inicio de sesión y perfil.
 * Todo el SQL de estas operaciones vive aquí (nunca en el controlador).
 */
class AuthService {
  // ---------------------------------------------------------------- registro
  async registrar({ correo, password, nombre }) {
    const datos = new Cuenta({ correo, nombre }); // el modelo valida

    const existe = await sql`
      SELECT 1 FROM authentication.cuenta WHERE correo = ${datos.correo}
    `;
    if (existe.rowCount > 0) {
      throw new ErrorHttp(409, 'El correo ya está registrado', [
        { campo: 'correo', mensaje: 'Ya existe una cuenta con este correo' },
      ]);
    }

    const passwordHash = await hashPassword(password);

    const { fila, verificacion } = await transaccion(async (tx) => {
      const r = await tx`
        INSERT INTO authentication.cuenta (correo, password_hash, nombre)
        VALUES (${datos.correo}, ${passwordHash}, ${datos.nombre})
        RETURNING id, correo, nombre, password_hash, verificado, estado,
                  fecha_creacion
      `;
      const v = await this.#crearVerificacion(tx, r.rows[0].id);
      return { fila: r.rows[0], verificacion: v };
    });

    const cuenta = Cuenta.desdeFila(fila);
    const correoEnviado = await this.#notificarVerificacion(cuenta, verificacion);
    return { cuenta: cuenta.toJSON(), correoEnviado };
  }

  // ------------------------------------------------- verificación por código
  async verificarCodigo({ correo, codigo }) {
    const r = await sql`
      SELECT c.id AS cuenta_id, c.verificado, v.id AS verificacion_id
      FROM authentication.cuenta c
      LEFT JOIN LATERAL (
        SELECT id FROM authentication.verificacion_correo
        WHERE cuenta_id = c.id AND usado = FALSE
        ORDER BY id DESC LIMIT 1
      ) v ON TRUE
      WHERE c.correo = ${correo}
    `;
    const fila = r.rows[0];

    if (!fila) {
      throw new ErrorHttp(400, 'El código no es válido o venció', [
        { campo: 'codigo', mensaje: 'No hay un código vigente para ese correo' },
      ]);
    }
    if (fila.verificado) {
      throw new ErrorHttp(400, 'La cuenta ya está verificada: el código ya se usó', [
        { campo: 'codigo', mensaje: 'Ya puede iniciar sesión' },
      ]);
    }
    if (!fila.verificacion_id) {
      throw new ErrorHttp(400, 'No hay un código vigente', [
        { campo: 'codigo', mensaje: 'Pida uno nuevo en /api/auth/reenviar-verificacion' },
      ]);
    }

    // Se suma el intento de forma atómica: aunque lleguen varias peticiones
    // a la vez, nunca se pasa de MAX_INTENTOS.
    const intento = await sql`
      UPDATE authentication.verificacion_correo
      SET intentos = intentos + 1
      WHERE id = ${fila.verificacion_id} AND usado = FALSE
        AND intentos < ${MAX_INTENTOS} AND vence_codigo > NOW()
      RETURNING intentos, hash_codigo
    `;

    if (intento.rowCount === 0) {
      const estado = await sql`
        SELECT vence_codigo > NOW() AS vigente
        FROM authentication.verificacion_correo WHERE id = ${fila.verificacion_id}
      `;
      const vencido = estado.rows[0] && !estado.rows[0].vigente;
      throw new ErrorHttp(
        400,
        vencido ? 'El código venció (15 minutos)' : 'Se agotaron los 5 intentos',
        [{ campo: 'codigo', mensaje: 'Pida un código nuevo en /api/auth/reenviar-verificacion' }]
      );
    }

    const { intentos, hash_codigo: hashGuardado } = intento.rows[0];
    if (!igualesEnTiempoConstante(hashSecreto(codigo), hashGuardado)) {
      const restantes = MAX_INTENTOS - intentos;
      throw new ErrorHttp(400, 'El código no es correcto', [
        {
          campo: 'codigo',
          mensaje: restantes > 0
            ? `Le quedan ${restantes} intento(s)`
            : 'Se agotaron los intentos: pida un código nuevo',
        },
      ]);
    }

    await this.#marcarVerificada(fila.verificacion_id, fila.cuenta_id, 'codigo');
  }

  // -------------------------------------------------- verificación por enlace
  async verificarEnlace({ token }) {
    const cuentaId = await transaccion(async (tx) => {
      const r = await tx`
        UPDATE authentication.verificacion_correo SET usado = TRUE
        WHERE hash_enlace = ${hashSecreto(token)} AND usado = FALSE
          AND vence_enlace > NOW()
        RETURNING cuenta_id
      `;
      if (r.rowCount === 0) {
        throw new ErrorHttp(400, 'El enlace no es válido, ya se usó o venció', [
          { campo: 'token', mensaje: 'Pida un enlace nuevo en /api/auth/reenviar-verificacion' },
        ]);
      }
      await tx`
        UPDATE authentication.cuenta
        SET verificado = TRUE, fecha_actualizacion = NOW()
        WHERE id = ${r.rows[0].cuenta_id}
      `;
      return r.rows[0].cuenta_id;
    });
    await bus.publicar(EVENTOS.CUENTA_VERIFICADA, { cuentaId, metodo: 'enlace' });
  }

  // ------------------------------------------------------------------ reenvío
  async reenviarVerificacion({ correo }) {
    const r = await sql`
      SELECT id, correo, nombre, password_hash, verificado,
             estado, fecha_creacion,
             EXISTS (
               SELECT 1 FROM authentication.verificacion_correo v
               WHERE v.cuenta_id = c.id
                 AND v.fecha_creacion > NOW() - INTERVAL '60 seconds'
             ) AS reciente
      FROM authentication.cuenta c
      WHERE correo = ${correo}
    `;
    const fila = r.rows[0];

    // Misma respuesta si no existe o ya está verificada: no se revela nada
    if (!fila || fila.verificado || !fila.estado) return;

    if (fila.reciente) {
      throw new ErrorHttp(429, 'Ya se envió un código hace menos de un minuto', [
        { campo: 'correo', mensaje: 'Espere un minuto antes de pedir otro' },
      ]);
    }

    const cuenta = Cuenta.desdeFila(fila);
    // Crear una verificación nueva anula las anteriores
    const verificacion = await transaccion((tx) => this.#crearVerificacion(tx, cuenta.id));
    const enviado = await this.#notificarVerificacion(cuenta, verificacion);
    if (!enviado) {
      throw new ErrorHttp(503, 'No se pudo enviar el correo de verificación', [
        { campo: 'correo', mensaje: 'Intente de nuevo en unos minutos' },
      ]);
    }
  }

  // ------------------------------------------------------------------- login
  async login({ correo, password }) {
    const r = await sql`
      SELECT c.id, c.correo, c.nombre, c.password_hash, c.verificado, c.estado,
             c.fecha_creacion,
             ARRAY(SELECT io.proveedor::text FROM authentication.identidad_oauth io
                   WHERE io.cuenta_id = c.id ORDER BY io.proveedor) AS proveedores
      FROM authentication.cuenta c WHERE c.correo = ${correo}
    `;
    const fila = r.rows[0];

    // Se calcula el hash aunque la cuenta no exista (mismo tiempo de respuesta)
    const claveCorrecta = await verificarPassword(
      password,
      fila?.password_hash ?? HASH_DE_RELLENO
    );

    // Mismo mensaje para correo inexistente o clave errada
    if (!fila || !fila.estado || !claveCorrecta) {
      throw new ErrorHttp(401, 'Correo o contraseña incorrectos');
    }
    if (!fila.verificado) {
      throw new ErrorHttp(403, 'La cuenta no está verificada', [
        { campo: 'correo', mensaje: 'Verifique su correo o pida un nuevo código' },
      ]);
    }

    const cuenta = Cuenta.desdeFila(fila);
    await bus.publicar(EVENTOS.INGRESO_EXITOSO, { cuentaId: cuenta.id, metodo: 'correo' });
    return { token: firmarToken(cuenta), cuenta: cuenta.toJSON() };
  }

  // ------------------------------------------------------------------ perfil
  async obtenerPerfil(cuentaId) {
    const r = await sql`
      SELECT c.id, c.correo, c.nombre, c.password_hash, c.verificado, c.estado,
             c.fecha_creacion,
             COALESCE(
               array_agg(io.proveedor::text ORDER BY io.proveedor)
                 FILTER (WHERE io.proveedor IS NOT NULL),
               '{}'
             ) AS proveedores
      FROM authentication.cuenta c
      LEFT JOIN authentication.identidad_oauth io ON io.cuenta_id = c.id
      WHERE c.id = ${cuentaId}
      GROUP BY c.id
    `;
    if (r.rowCount === 0 || !r.rows[0].estado) {
      throw new ErrorHttp(404, 'La cuenta no existe');
    }
    return Cuenta.desdeFila(r.rows[0]).toJSON();
  }

  // ---------------------------------------------------------------- privados
  /** Anula las verificaciones pendientes y crea una nueva (código + enlace) */
  async #crearVerificacion(tx, cuentaId) {
    await tx`
      UPDATE authentication.verificacion_correo SET usado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado = FALSE
    `;
    const codigo = generarCodigoNumerico();
    const token = generarTokenAleatorio();
    await tx`
      INSERT INTO authentication.verificacion_correo
        (cuenta_id, hash_codigo, hash_enlace, vence_codigo, vence_enlace)
      VALUES (${cuentaId}, ${hashSecreto(codigo)}, ${hashSecreto(token)},
              NOW() + INTERVAL '15 minutes', NOW() + INTERVAL '24 hours')
    `;
    return { codigo, enlace: `${PUBLIC_URL}/api/auth/verificar?token=${token}` };
  }

  /** Publica el evento; el suscriptor de correo hace el envío (Observer) */
  async #notificarVerificacion(cuenta, { codigo, enlace }) {
    const resultados = await bus.publicar(EVENTOS.VERIFICACION_SOLICITADA, {
      cuentaId: cuenta.id,
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      codigo,
      enlace,
    });
    return resultados.some((r) => r?.tipo === 'correo' && r.exito === true);
  }

  async #marcarVerificada(verificacionId, cuentaId, metodo) {
    await transaccion(async (tx) => {
      const r = await tx`
        UPDATE authentication.verificacion_correo SET usado = TRUE
        WHERE id = ${verificacionId} AND usado = FALSE
        RETURNING id
      `;
      if (r.rowCount === 0) {
        throw new ErrorHttp(400, 'El código ya se usó');
      }
      await tx`
        UPDATE authentication.cuenta
        SET verificado = TRUE, fecha_actualizacion = NOW()
        WHERE id = ${cuentaId}
      `;
    });
    await bus.publicar(EVENTOS.CUENTA_VERIFICADA, { cuentaId, metodo });
  }
}

module.exports = AuthService;
