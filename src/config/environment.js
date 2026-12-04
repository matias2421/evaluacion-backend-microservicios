'use strict';

/**
 * Configuración del servicio de autenticación.
 * Lee y valida las variables de entorno una sola vez, al arrancar.
 * Si falta una obligatoria, el servicio no inicia (mejor fallar temprano
 * que fallar a mitad de una petición).
 */

const OBLIGATORIAS = [
  'JWT_SECRET',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'EMAILJS_SERVICE_ID',
  'EMAILJS_TEMPLATE_ID',
  'EMAILJS_PUBLIC_KEY',
  'EMAILJS_PRIVATE_KEY',
  'PUBLIC_URL',
  'APP_REDIRECT_URL',
];

const faltantes = OBLIGATORIAS.filter((clave) => !process.env[clave]?.trim());
if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  process.exit(1);
}

function urlValida(nombre, { soloHttp }) {
  const valor = process.env[nombre].trim().replace(/\/+$/, '');
  try {
    const url = new URL(valor);
    if (soloHttp && !['http:', 'https:'].includes(url.protocol)) {
      throw new Error('protocolo');
    }
    return valor;
  } catch {
    console.error(`La variable ${nombre} no es una dirección válida`);
    process.exit(1);
  }
}

/** Un proveedor OAuth está configurado si sus dos valores son reales. */
function valorReal(nombre) {
  const valor = process.env[nombre]?.trim();
  if (!valor || /^(PEGAR_AQUI|tu_)/i.test(valor)) return null;
  return valor;
}

/**
 * Direcciones de retorno que un cliente puede pedir con `?retorno=` al
 * iniciar el ingreso con un proveedor. Admiten `*` como comodín dentro de un
 * tramo. `APP_REDIRECT_URL` siempre está permitida, aunque no se liste.
 */
function listaRetornos(valor) {
  return Object.freeze(
    (valor || '').split(',').map((r) => r.trim()).filter(Boolean)
  );
}

function listaOrigenes(valor) {
  if (!valor || valor.trim() === '*') return '*';
  return valor.split(',').map((o) => o.trim()).filter(Boolean);
}

module.exports = Object.freeze({
  PORT: parseInt(process.env.PORT, 10) || 3001,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h',
  DB: Object.freeze({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  }),
  EMAILJS: Object.freeze({
    serviceId: process.env.EMAILJS_SERVICE_ID,
    templateId: process.env.EMAILJS_TEMPLATE_ID,
    publicKey: process.env.EMAILJS_PUBLIC_KEY,
    privateKey: process.env.EMAILJS_PRIVATE_KEY,
  }),
  GOOGLE: Object.freeze({
    clientId: valorReal('GOOGLE_CLIENT_ID'),
    clientSecret: valorReal('GOOGLE_CLIENT_SECRET'),
  }),
  FACEBOOK: Object.freeze({
    clientId: valorReal('FACEBOOK_APP_ID'),
    clientSecret: valorReal('FACEBOOK_APP_SECRET'),
    versionGraph: process.env.FACEBOOK_GRAPH_VERSION || 'v23.0',
  }),
  // Dirección pública de ESTE servicio (para el enlace del correo y las
  // direcciones de retorno de Google y Facebook)
  PUBLIC_URL: urlValida('PUBLIC_URL', { soloHttp: true }),
  // A dónde vuelve el navegador tras OAuth (página de prueba o enlace
  // profundo de la app, p. ej. miapp://auth)
  APP_REDIRECT_URL: urlValida('APP_REDIRECT_URL', { soloHttp: false }),
  // Otras direcciones de retorno aceptadas, separadas por comas (opcional)
  APP_REDIRECT_URLS: listaRetornos(process.env.APP_REDIRECT_URLS),
  CORS_ORIGIN: listaOrigenes(process.env.CORS_ORIGIN),
});
