// Crear la cuenta y verificarla.
//
// El inicio de sesión no vive aquí: lo hace el contexto de sesión, porque
// además de llamar al servicio tiene que guardar el token. Estas tres no
// abren sesión, así que son funciones sueltas.

import { apiAuth } from './cliente';

/** Normaliza el correo igual que el servidor: sin espacios y en minúsculas. */
function normalizar(correo) {
  return correo.trim().toLowerCase();
}

/**
 * Crea la cuenta y pide el envío del código.
 *
 * Responde 201 aunque el correo no haya salido (el servicio lo dice en
 * `correoEnviado`), 409 si el correo ya está registrado y 400 con el campo
 * que falla.
 */
export async function registrar({ correo, nombre, password }) {
  const { data } = await apiAuth.post('/api/auth/registro', {
    correo: normalizar(correo),
    nombre: nombre.trim(),
    password,
  });
  return data;
}

/**
 * Confirma la cuenta con el código de 6 dígitos del correo.
 *
 * El código vence en 15 minutos, admite 5 intentos y sirve una sola vez; el
 * 400 que devuelve dice cuál de esos casos ocurrió.
 */
export async function verificarCodigo({ correo, codigo }) {
  const { data } = await apiAuth.post('/api/auth/verificar', {
    correo: normalizar(correo),
    codigo: codigo.trim(),
  });
  return data;
}

/**
 * Pide otro código y anula el anterior.
 *
 * Responde lo mismo exista o no la cuenta, para no revelar qué correos están
 * registrados, y 429 si se pide dos veces en menos de un minuto.
 */
export async function reenviarVerificacion(correo) {
  const { data } = await apiAuth.post('/api/auth/reenviar-verificacion', {
    correo: normalizar(correo),
  });
  return data;
}
