'use strict';

const crypto = require('crypto');
const ProveedorOAuth = require('./ProveedorOAuth');

/** Estrategia concreta: Facebook Login (Graph API) */
class FacebookProveedor extends ProveedorOAuth {
  constructor(opciones) {
    super(opciones);
    this.versionGraph = opciones.versionGraph;
  }

  urlAutorizacion(state) {
    const url = new URL(`https://www.facebook.com/${this.versionGraph}/dialog/oauth`);
    url.search = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'email,public_profile',
      // Si la persona negó antes el correo, Facebook no lo vuelve a pedir
      // a menos que la app lo solicite de nuevo de forma explícita.
      auth_type: 'rerequest',
      state,
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(code) {
    const url = new URL(`https://graph.facebook.com/${this.versionGraph}/oauth/access_token`);
    url.search = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      code,
    }).toString();
    const datos = await this.pedirJSON(url);
    return datos.access_token;
  }

  /** URL de la Graph API firmada con appsecret_proof (prueba de que la
   *  petición la hace el servidor que tiene el secreto) */
  urlGraph(ruta, accessToken, parametros = {}) {
    const url = new URL(`https://graph.facebook.com/${this.versionGraph}${ruta}`);
    url.search = new URLSearchParams({
      ...parametros,
      access_token: accessToken,
      appsecret_proof: crypto
        .createHmac('sha256', this.clientSecret)
        .update(accessToken)
        .digest('hex'),
    }).toString();
    return url;
  }

  pedirPerfil(accessToken) {
    return this.pedirJSON(this.urlGraph('/me', accessToken, { fields: 'id,name,email' }));
  }

  /** Estado del permiso email: 'granted', 'declined' o 'desconocido' */
  async estadoPermisoCorreo(accessToken) {
    try {
      const { data = [] } = await this.pedirJSON(this.urlGraph('/me/permissions', accessToken));
      return data.find((p) => p.permission === 'email')?.status || 'no_solicitado';
    } catch {
      return 'desconocido';
    }
  }

  /** Si falta el correo, averigua por qué (permiso negado o cuenta sin
   *  correo confirmado) para dar un mensaje claro */
  async obtenerIdentidad(code) {
    const accessToken = await this.intercambiarCodigo(code);
    const identidad = this.adaptarPerfil(await this.pedirPerfil(accessToken));
    if (!identidad.correo) {
      identidad.permisoCorreo = await this.estadoPermisoCorreo(accessToken);
      console.warn(`[OAuth facebook] perfil sin correo; permiso email: ${identidad.permisoCorreo}`);
    }
    return identidad;
  }

  /** { id, name, email? } -> identidad común. email falta si la persona
   *  no lo autorizó o su cuenta no tiene uno confirmado. */
  adaptarPerfil(perfil) {
    return {
      proveedor: this.nombre,
      proveedorId: String(perfil.id),
      correo: perfil.email || null,
      nombre: perfil.name || null,
    };
  }
}

module.exports = FacebookProveedor;
