'use strict';

/**
 * A dónde vuelve el navegador al terminar el ingreso con un proveedor.
 *
 * Por defecto es `APP_REDIRECT_URL`, una sola dirección. El problema es que
 * los clientes son varios y cada uno vuelve a un sitio distinto: la app en el
 * teléfono a `appmovil://auth`, la misma app en el navegador a
 * `http://localhost:8081/auth`, y quien prueba el backend sin la app a su
 * página de prueba. Con una sola variable hay que elegir, y quien no fue
 * elegido se queda sin ingreso.
 *
 * Por eso el cliente puede pedir su dirección al iniciar el flujo
 * (`GET /api/auth/google?retorno=...`). Para que eso no se convierta en un
 * redirector abierto —cualquiera mandaría el código de ingreso a donde
 * quisiera— solo se aceptan las direcciones de `APP_REDIRECT_URLS`, que
 * admiten `*` como comodín dentro de un mismo tramo (`exp://*\/--/auth`
 * cubre la IP y el puerto cambiantes de Expo Go). Si no se pide ninguna, o
 * la pedida no está en la lista, se usa `APP_REDIRECT_URL` igual que antes.
 *
 * La dirección elegida viaja dentro del propio `state`, después de un punto
 * (`<64 hex>.<base64url>`), así no hace falta guardarla en la base: el
 * proveedor nos devuelve el `state` tal cual se lo dimos. Manipularlo no
 * sirve de nada, porque al volver se comprueba contra la misma lista.
 */

const { APP_REDIRECT_URL, APP_REDIRECT_URLS } = require('../config/environment');

const LARGO_MAXIMO = 300;

/** Convierte un patrón con `*` en expresión regular (el `*` no cruza `/`). */
function aExpresion(patron) {
  const escapado = patron.replace(
    /[.*+?^${}()|[\]\\]/g,
    (caracter) => (caracter === '*' ? '\u0000' : `\\${caracter}`)
  );
  return new RegExp(`^${escapado.replace(/\u0000/g, '[^/]*')}$`);
}

const PERMITIDOS = [APP_REDIRECT_URL, ...APP_REDIRECT_URLS].map(aExpresion);

/** Devuelve la dirección si está permitida; null en cualquier otro caso. */
function retornoPermitido(valor) {
  if (typeof valor !== 'string') return null;
  const limpio = valor.trim();
  if (limpio.length === 0 || limpio.length > LARGO_MAXIMO) return null;
  return PERMITIDOS.some((patron) => patron.test(limpio)) ? limpio : null;
}

/** Mete la dirección dentro del state, si está permitida. */
function guardarEnState(aleatorio, retorno) {
  const permitido = retornoPermitido(retorno);
  if (!permitido) return aleatorio;
  return `${aleatorio}.${Buffer.from(permitido, 'utf8').toString('base64url')}`;
}

/** La parte aleatoria del state, que es la que se valida contra la base. */
function parteAleatoria(state) {
  if (typeof state !== 'string') return '';
  const punto = state.indexOf('.');
  return punto < 0 ? state : state.slice(0, punto);
}

/** La dirección de retorno que pidió el cliente, o null si no pidió ninguna. */
function retornoDeState(state) {
  if (typeof state !== 'string') return null;
  const punto = state.indexOf('.');
  if (punto < 0) return null;
  try {
    const texto = Buffer.from(state.slice(punto + 1), 'base64url').toString('utf8');
    return retornoPermitido(texto);
  } catch {
    return null;
  }
}

/** ¿Es un enlace profundo de una app (appmovil://, exp://) y no una web? */
function esEnlaceProfundo(url) {
  try {
    return !['http:', 'https:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

/**
 * Comprueba una dirección completa de vuelta, con sus parámetros.
 *
 * Es la que llega a la página puente, así que puede venir manipulada: se
 * valida la parte de antes del `?` contra la misma lista de siempre.
 */
function destinoPermitido(url) {
  if (typeof url !== 'string') return null;
  const base = url.split('?')[0];
  return retornoPermitido(base) ? url : null;
}

module.exports = {
  retornoPermitido,
  guardarEnState,
  parteAleatoria,
  retornoDeState,
  esEnlaceProfundo,
  destinoPermitido,
};
