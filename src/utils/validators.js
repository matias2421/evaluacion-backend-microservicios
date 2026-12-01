'use strict';

const { ErrorValidacion } = require('./errores');

/**
 * Validación de lo que entra por HTTP. Cada función devuelve los datos ya
 * normalizados o lanza ErrorValidacion (400) con TODOS los campos que
 * fallaron, no solo el primero.
 */

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_CORREO = 255;
const MAX_NOMBRE = 255;
const MAX_PASSWORD = 128;

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function errorCorreo(correo) {
  if (!correo) return 'El correo es obligatorio';
  if (correo.length > MAX_CORREO) {
    return `El correo no puede superar ${MAX_CORREO} caracteres`;
  }
  if (!REGEX_CORREO.test(correo)) return 'El correo no tiene un formato válido';
  return null;
}

/** Mínimo 8 caracteres, con mayúscula, minúscula y número */
function erroresPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return ['La contraseña es obligatoria'];
  }
  const errores = [];
  if (password.length < 8) errores.push('Debe tener al menos 8 caracteres');
  if (password.length > MAX_PASSWORD) {
    errores.push(`No puede superar ${MAX_PASSWORD} caracteres`);
  }
  if (!/[A-ZÁÉÍÓÚÑ]/.test(password)) errores.push('Debe incluir una mayúscula');
  if (!/[a-záéíóúñ]/.test(password)) errores.push('Debe incluir una minúscula');
  if (!/[0-9]/.test(password)) errores.push('Debe incluir un número');
  return errores;
}

function lanzarSiHayErrores(detalles) {
  if (detalles.length > 0) throw new ErrorValidacion(detalles);
}

function validarRegistro(body = {}) {
  const correo = texto(body.correo).toLowerCase();
  const nombre = texto(body.nombre);
  const { password } = body;
  const detalles = [];

  const eCorreo = errorCorreo(correo);
  if (eCorreo) detalles.push({ campo: 'correo', mensaje: eCorreo });

  for (const mensaje of erroresPassword(password)) {
    detalles.push({ campo: 'password', mensaje });
  }

  if (!nombre) {
    detalles.push({ campo: 'nombre', mensaje: 'El nombre es obligatorio' });
  } else if (nombre.length > MAX_NOMBRE) {
    detalles.push({
      campo: 'nombre',
      mensaje: `El nombre no puede superar ${MAX_NOMBRE} caracteres`,
    });
  }

  lanzarSiHayErrores(detalles);
  return { correo, password, nombre };
}

function validarLogin(body = {}) {
  const correo = texto(body.correo).toLowerCase();
  const { password } = body;
  const detalles = [];

  const eCorreo = errorCorreo(correo);
  if (eCorreo) detalles.push({ campo: 'correo', mensaje: eCorreo });
  if (typeof password !== 'string' || password.length === 0) {
    detalles.push({ campo: 'password', mensaje: 'La contraseña es obligatoria' });
  } else if (password.length > MAX_PASSWORD) {
    detalles.push({ campo: 'password', mensaje: 'La contraseña es demasiado larga' });
  }

  lanzarSiHayErrores(detalles);
  return { correo, password };
}

function validarCorreo(body = {}) {
  const correo = texto(body.correo).toLowerCase();
  const eCorreo = errorCorreo(correo);
  lanzarSiHayErrores(eCorreo ? [{ campo: 'correo', mensaje: eCorreo }] : []);
  return { correo };
}

function validarCodigoVerificacion(body = {}) {
  const correo = texto(body.correo).toLowerCase();
  const codigo = texto(String(body.codigo ?? ''));
  const detalles = [];

  const eCorreo = errorCorreo(correo);
  if (eCorreo) detalles.push({ campo: 'correo', mensaje: eCorreo });
  if (!/^\d{6}$/.test(codigo)) {
    detalles.push({ campo: 'codigo', mensaje: 'El código debe tener 6 dígitos' });
  }

  lanzarSiHayErrores(detalles);
  return { correo, codigo };
}

function validarTokenEnlace(query = {}) {
  const token = texto(query.token);
  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new ErrorValidacion([
      { campo: 'token', mensaje: 'El enlace de verificación no es válido' },
    ]);
  }
  return { token };
}

function validarCodigoOAuth(body = {}) {
  const codigo = texto(body.codigo);
  if (!/^[a-f0-9]{64}$/.test(codigo)) {
    throw new ErrorValidacion([
      { campo: 'codigo', mensaje: 'El código de un solo uso no es válido' },
    ]);
  }
  return { codigo };
}

module.exports = {
  validarRegistro,
  validarLogin,
  validarCorreo,
  validarCodigoVerificacion,
  validarTokenEnlace,
  validarCodigoOAuth,
  REGEX_CORREO,
};
