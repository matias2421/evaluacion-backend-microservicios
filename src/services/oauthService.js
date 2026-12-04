'use strict';

const { sql, transaccion } = require('../config/database');
const Cuenta = require('../models/Cuenta');
const { crearProveedor } = require('../oauth/fabricaProveedores');
const { firmarToken } = require('../utils/token');
const { generarTokenAleatorio, hashSecreto } = require('../utils/seguridad');
const { guardarEnState, parteAleatoria } = require('../utils/retornos');
const { ErrorHttp } = require('../utils/errores');
const { bus, EVENTOS } = require('../eventos/busEventos');

/** Error del flujo OAuth con un motivo corto que viaja en la redirección */
class ErrorOAuth extends ErrorHttp {
  constructor(statusCode, motivo, mensaje) {
    super(statusCode, mensaje);
    this.motivo = motivo;
  }
}

/**
 * Flujo OAuth 2.0 Authorization Code, igual para todos los proveedores:
 * el proveedor concreto (Google, Facebook) es una estrategia que entrega
 * la fábrica. El state, los códigos de un solo uso y su vencimiento se
 * guardan en la base (no en memoria), así funciona aunque el servicio se
 * reinicie o corra en varias instancias.
 */
class OAuthService {
  /**
   * Paso 1: crea el state y devuelve la URL del proveedor.
   *
   * `retorno` es la dirección a la que el cliente quiere volver. Solo se
   * respeta si está en la lista de permitidas; viaja dentro del state, que
   * el proveedor nos devuelve intacto en el callback.
   */
  async iniciar(nombreProveedor, retorno) {
    const proveedor = crearProveedor(nombreProveedor);
    const state = generarTokenAleatorio();
    await sql`
      INSERT INTO authentication.oauth_state (hash_state, proveedor, vencimiento)
      VALUES (${hashSecreto(state)}, ${proveedor.nombre},
              NOW() + INTERVAL '10 minutes')
    `;
    return proveedor.urlAutorizacion(guardarEnState(state, retorno));
  }

  /** Paso 2 (callback): valida el state, obtiene la identidad, crea o
   *  vincula la cuenta y entrega un código de un solo uso (5 minutos). */
  async completar(nombreProveedor, { code, state, error }) {
    const proveedor = crearProveedor(nombreProveedor);
    await this.#consumirState(proveedor, state);

    if (error) {
      throw new ErrorOAuth(401, 'cancelado', `Se canceló el ingreso con ${proveedor.etiqueta}`);
    }
    if (typeof code !== 'string' || code.length === 0) {
      throw new ErrorOAuth(400, 'sin_codigo', `${proveedor.etiqueta} no envió el código de autorización`);
    }

    const identidad = await proveedor.obtenerIdentidad(code);
    if (!identidad.correo) {
      const motivo = identidad.permisoCorreo === 'granted'
        ? 'Su cuenta no tiene un correo confirmado como contacto principal.'
        : 'No se autorizó compartir el correo.';
      throw new ErrorOAuth(
        400,
        'sin_correo',
        `${proveedor.etiqueta} no entregó un correo electrónico. ${motivo} ` +
          'Autorice el permiso de correo o ingrese con otro método.'
      );
    }

    const cuentaId = await this.#vincularCuenta(identidad);

    const codigo = generarTokenAleatorio();
    await sql`
      INSERT INTO authentication.oauth_codigo (hash_codigo, cuenta_id, vencimiento)
      VALUES (${hashSecreto(codigo)}, ${cuentaId}, NOW() + INTERVAL '5 minutes')
    `;
    await bus.publicar(EVENTOS.INGRESO_EXITOSO, { cuentaId, metodo: proveedor.nombre });
    return codigo;
  }

  /** Paso 3: el cliente cambia el código de un solo uso por el JWT */
  async canjearCodigo({ codigo }) {
    const r = await sql`
      UPDATE authentication.oauth_codigo SET usado = TRUE
      WHERE hash_codigo = ${hashSecreto(codigo)} AND usado = FALSE
        AND vencimiento > NOW()
      RETURNING cuenta_id
    `;
    if (r.rowCount === 0) {
      throw new ErrorHttp(401, 'El código no es válido, ya se usó o venció');
    }

    const c = await sql`
      SELECT c.id, c.correo, c.nombre, c.password_hash, c.verificado, c.estado,
             c.fecha_creacion,
             ARRAY(SELECT io.proveedor::text FROM authentication.identidad_oauth io
                   WHERE io.cuenta_id = c.id ORDER BY io.proveedor) AS proveedores
      FROM authentication.cuenta c WHERE c.id = ${r.rows[0].cuenta_id}
    `;
    if (c.rowCount === 0 || !c.rows[0].estado) {
      throw new ErrorHttp(401, 'La cuenta no está disponible');
    }
    const cuenta = Cuenta.desdeFila(c.rows[0]);
    return { token: firmarToken(cuenta), cuenta: cuenta.toJSON() };
  }

  // ---------------------------------------------------------------- privados
  async #consumirState(proveedor, state) {
    // Lo que se valida contra la base es la parte aleatoria; lo que venga
    // después del punto es la dirección de retorno, que no da ningún permiso.
    const aleatorio = parteAleatoria(state);
    if (!/^[a-f0-9]{64}$/.test(aleatorio)) {
      throw new ErrorOAuth(400, 'state_invalido', 'La solicitud de ingreso no es válida. Empiece de nuevo.');
    }
    // Un solo uso: se marca como usado en la misma sentencia que lo valida
    const r = await sql`
      UPDATE authentication.oauth_state SET usado = TRUE
      WHERE hash_state = ${hashSecreto(aleatorio)} AND proveedor = ${proveedor.nombre}
        AND usado = FALSE AND vencimiento > NOW()
      RETURNING id
    `;
    if (r.rowCount === 0) {
      throw new ErrorOAuth(400, 'state_invalido', 'La solicitud de ingreso venció o ya se usó. Empiece de nuevo.');
    }
  }

  /**
   * Una sola cuenta por correo:
   *  - identidad ya vinculada -> esa cuenta
   *  - correo ya registrado   -> se vincula la identidad a esa cuenta; si
   *    no estaba verificada se anula su contraseña (nadie se apropia de un
   *    correo ajeno) y queda verificada por el proveedor
   *  - correo nuevo           -> cuenta nueva, verificada y sin contraseña
   */
  #vincularCuenta({ proveedor, proveedorId, correo, nombre }) {
    const correoNormal = correo.trim().toLowerCase();
    const nombreCuenta = (nombre || correoNormal.split('@')[0]).trim().slice(0, 255);

    return transaccion(async (tx) => {
      const identidad = await tx`
        SELECT io.cuenta_id, c.estado
        FROM authentication.identidad_oauth io
        JOIN authentication.cuenta c ON c.id = io.cuenta_id
        WHERE io.proveedor = ${proveedor} AND io.proveedor_id = ${proveedorId}
      `;
      if (identidad.rowCount > 0) {
        if (!identidad.rows[0].estado) {
          throw new ErrorOAuth(401, 'cuenta_inactiva', 'La cuenta está desactivada');
        }
        return identidad.rows[0].cuenta_id;
      }

      const existente = await tx`
        SELECT id, verificado, estado FROM authentication.cuenta
        WHERE correo = ${correoNormal} FOR UPDATE
      `;

      let cuentaId;
      if (existente.rowCount > 0) {
        const fila = existente.rows[0];
        if (!fila.estado) {
          throw new ErrorOAuth(401, 'cuenta_inactiva', 'La cuenta está desactivada');
        }
        cuentaId = fila.id;
        if (!fila.verificado) {
          await tx`
            UPDATE authentication.cuenta
            SET password_hash = NULL, verificado = TRUE, fecha_actualizacion = NOW()
            WHERE id = ${cuentaId}
          `;
          await tx`
            UPDATE authentication.verificacion_correo SET usado = TRUE
            WHERE cuenta_id = ${cuentaId} AND usado = FALSE
          `;
        }
      } else {
        const nueva = new Cuenta({ correo: correoNormal, nombre: nombreCuenta });
        const r = await tx`
          INSERT INTO authentication.cuenta (correo, nombre, verificado)
          VALUES (${nueva.correo}, ${nueva.nombre}, TRUE)
          RETURNING id
        `;
        cuentaId = r.rows[0].id;
      }

      await tx`
        INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_id)
        VALUES (${cuentaId}, ${proveedor}, ${proveedorId})
        ON CONFLICT DO NOTHING
      `;
      return cuentaId;
    });
  }
}

module.exports = OAuthService;
module.exports.ErrorOAuth = ErrorOAuth;
