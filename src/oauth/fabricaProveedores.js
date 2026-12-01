'use strict';

const { GOOGLE, FACEBOOK, PUBLIC_URL } = require('../config/environment');
const { ErrorHttp } = require('../utils/errores');
const GoogleProveedor = require('./GoogleProveedor');
const FacebookProveedor = require('./FacebookProveedor');

/**
 * Patrón Factory Method: crea la estrategia OAuth que corresponde al nombre
 * pedido en la ruta (/api/auth/google, /api/auth/facebook). Quien la usa
 * no hace `new GoogleProveedor(...)` ni conoce sus credenciales.
 * Agregar un proveedor = una clase nueva + una línea en este registro.
 */
const REGISTRO = {
  google: () =>
    new GoogleProveedor({
      nombre: 'google',
      etiqueta: 'Google',
      ...GOOGLE,
      redirectUri: `${PUBLIC_URL}/api/auth/google/callback`,
    }),
  facebook: () =>
    new FacebookProveedor({
      nombre: 'facebook',
      etiqueta: 'Facebook',
      ...FACEBOOK,
      redirectUri: `${PUBLIC_URL}/api/auth/facebook/callback`,
    }),
};

function crearProveedor(nombre) {
  const fabricar = REGISTRO[nombre];
  if (!fabricar) {
    throw new ErrorHttp(404, `Proveedor de ingreso no soportado: ${nombre}`);
  }
  const proveedor = fabricar();
  if (!proveedor.configurado) {
    throw new ErrorHttp(503, `El ingreso con ${proveedor.etiqueta} no está configurado en el servidor`);
  }
  return proveedor;
}

module.exports = { crearProveedor, PROVEEDORES: Object.keys(REGISTRO) };
