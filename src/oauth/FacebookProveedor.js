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

  pedirPerfil(accessToken) {
    const url = new URL(`https://graph.facebook.com/${this.versionGraph}/me`);
    url.search = new URLSearchParams({
      fields: 'id,name,email',
      access_token: accessToken,
      // Prueba de que la petición la hace el servidor que tiene el secreto
      appsecret_proof: crypto
        .createHmac('sha256', this.clientSecret)
        .update(accessToken)
        .digest('hex'),
    }).toString();
    return this.pedirJSON(url);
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
