// Ingreso con Google o Facebook (OAuth 2.0).
//
// Cómo funciona, de principio a fin:
//
//   1. La app abre el navegador en
//      {AUTH_URL}/api/auth/{proveedor}?retorno={su dirección de vuelta}.
//   2. El servicio redirige al proveedor; el usuario entra allí.
//   3. El proveedor vuelve al callback del servicio, que crea un código de un
//      solo uso (vence en 5 minutos) y redirige a esa dirección con
//      ?proveedor=…&codigo=…  (o ?error=…&mensaje=… si algo falló).
//   4. La app recoge ese código y lo cambia por el JWT en
//      POST /api/auth/oauth/token.
//
// El JWT nunca viaja en la dirección: solo el código de un solo uso.

import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { direcciones } from '../api/cliente';

/**
 * La dirección a la que debe volver el navegador al terminar.
 *
 * Cambia según dónde corra la app: `appmovil://auth` en una compilación
 * propia, `exp://…/--/auth` dentro de Expo Go y `http://localhost:8081/auth`
 * en navegador. Se le manda al servicio en `?retorno=`, y él la respeta
 * siempre que esté en su lista `APP_REDIRECT_URLS`; si no lo está, vuelve a
 * su `APP_REDIRECT_URL` y la app no recibe nada.
 */
export function direccionDeRetorno() {
  // En navegador no sirve Linking.createURL: devuelve siempre la raíz del
  // dominio, y el sitio publicado vive bajo /<nombre-del-repositorio>. Eso
  // mandaba al proveedor a volver a una dirección que no existe.
  //
  // Resolver 'auth' contra la dirección actual sí respeta la carpeta en la
  // que esté la app, se publique donde se publique.
  if (Platform.OS === 'web') {
    return new URL('auth', window.location.href).toString();
  }

  return Linking.createURL('auth');
}

/** Fallo del ingreso con un proveedor, con el mismo aspecto que ErrorApi. */
export class ErrorOAuth extends Error {
  constructor(mensaje, motivo) {
    super(mensaje);
    this.name = 'ErrorOAuth';
    this.motivo = motivo;
    this.detalles = [];
  }

  get textoDetalles() {
    return '';
  }
}

/**
 * Abre el navegador, espera a que el flujo termine y devuelve el código de un
 * solo uso. Devuelve null si la persona cerró el navegador sin terminar.
 */
export async function pedirCodigo(proveedor) {
  const retorno = direccionDeRetorno();
  const url = `${direcciones.AUTH_URL}/api/auth/${proveedor}`
    + `?retorno=${encodeURIComponent(retorno)}`;
  const resultado = await WebBrowser.openAuthSessionAsync(url, retorno);

  if (resultado.type !== 'success' || !resultado.url) {
    return null;
  }

  const { queryParams } = Linking.parse(resultado.url);

  if (queryParams?.error) {
    throw new ErrorOAuth(
      queryParams.mensaje || 'No se pudo completar el ingreso.',
      queryParams.error
    );
  }

  if (!queryParams?.codigo) {
    throw new ErrorOAuth('El proveedor no devolvió ningún código.', 'sin_codigo');
  }

  return queryParams.codigo;
}
