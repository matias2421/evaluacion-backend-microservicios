'use strict';

const ProveedorOAuth = require('./ProveedorOAuth');

/** Estrategia concreta: Google (OpenID Connect) */
class GoogleProveedor extends ProveedorOAuth {
  urlAutorizacion(state) {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(code) {
    const datos = await this.pedirJSON('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    return datos.access_token;
  }

  pedirPerfil(accessToken) {
    return this.pedirJSON('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /** { sub, email, email_verified, name } -> identidad común */
  adaptarPerfil(perfil) {
    return {
      proveedor: this.nombre,
      proveedorId: String(perfil.sub),
      // Solo se acepta un correo que Google ya verificó
      correo: perfil.email && perfil.email_verified ? perfil.email : null,
      nombre: perfil.name || null,
    };
  }
}

module.exports = GoogleProveedor;
