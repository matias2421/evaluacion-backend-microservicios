'use strict';

const { APP_REDIRECT_URL, JWT_EXPIRES_IN } = require('../config/environment');
const {
  validarRegistro,
  validarLogin,
  validarCorreo,
  validarCodigoVerificacion,
  validarTokenEnlace,
  validarCodigoOAuth,
} = require('../utils/validators');
const { ErrorHttp } = require('../utils/errores');
const { retornoDeState } = require('../utils/retornos');
const { escaparHtml, paginaHtml } = require('../utils/html');

// Facebook puede llamar al callback varias veces seguidas con el mismo
// code y state. Las repeticiones esperan el resultado de la primera y
// reciben la misma redirección, en vez de chocar con el state ya usado.
// La base sigue siendo la fuente de verdad: esto solo evita duplicados
// casi simultáneos en una misma instancia.
const VENTANA_REPETIDOS_MS = 60 * 1000;
const callbacksEnCurso = new Map(); // "proveedor:state" -> { promesa, expira }

function limpiarCallbacksVencidos() {
  const ahora = Date.now();
  for (const [clave, { expira }] of callbacksEnCurso) {
    if (expira < ahora) callbacksEnCurso.delete(clave);
  }
}

/**
 * Controlador de autenticación: solo HTTP (leer la petición, validar la
 * entrada, llamar al service y armar la respuesta). Sin SQL.
 */
class AuthController {
  constructor(authService, oauthService) {
    this.authService = authService;
    this.oauthService = oauthService;
  }

  registro = async (req, res, next) => {
    try {
      const datos = validarRegistro(req.body);
      const { cuenta, correoEnviado } = await this.authService.registrar(datos);
      res.status(201).json({
        mensaje: correoEnviado
          ? 'Cuenta creada. Le enviamos un código de verificación (vence en 15 minutos).'
          : 'Cuenta creada, pero no se pudo enviar el correo de verificación. ' +
            'Pida el reenvío en POST /api/auth/reenviar-verificacion.',
        correoEnviado,
        cuenta,
      });
    } catch (err) {
      next(err);
    }
  };

  verificarCodigo = async (req, res, next) => {
    try {
      const datos = validarCodigoVerificacion(req.body);
      await this.authService.verificarCodigo(datos);
      res.status(200).json({ mensaje: 'Cuenta verificada. Ya puede iniciar sesión.' });
    } catch (err) {
      next(err);
    }
  };

  /** Enlace del correo: HTML si lo abre un navegador, JSON si no */
  verificarEnlace = async (req, res, next) => {
    try {
      await this.authService.verificarEnlace(validarTokenEnlace(req.query));
      const mensaje = 'Cuenta verificada. Ya puede iniciar sesión.';
      res.status(200).format({
        'application/json': () => res.json({ mensaje }),
        'text/html': () => res.send(paginaHtml({
          titulo: 'Cuenta verificada',
          contenido: `<h1 class="ok">Cuenta verificada</h1><p>${mensaje}</p>`,
        })),
      });
    } catch (err) {
      // Postman/la app (Accept: */*) reciben JSON; un navegador, HTML
      if (!(err instanceof ErrorHttp) || req.accepts(['json', 'html']) !== 'html') {
        return next(err);
      }
      res.status(err.statusCode).send(paginaHtml({
        titulo: 'No se pudo verificar',
        contenido: `<h1 class="error">No se pudo verificar la cuenta</h1>
          <p>${escaparHtml(err.message)}.</p>
          <p class="nota">Puede pedir un enlace nuevo desde la aplicación.</p>`,
      }));
    }
  };

  reenviarVerificacion = async (req, res, next) => {
    try {
      await this.authService.reenviarVerificacion(validarCorreo(req.body));
      res.status(200).json({
        mensaje: 'Si la cuenta existe y está pendiente de verificación, le enviamos ' +
          'un código nuevo. Los anteriores quedaron anulados.',
      });
    } catch (err) {
      next(err);
    }
  };

  login = async (req, res, next) => {
    try {
      const { token, cuenta } = await this.authService.login(validarLogin(req.body));
      res.status(200).json(this.#respuestaSesion(token, cuenta));
    } catch (err) {
      next(err);
    }
  };

  perfil = async (req, res, next) => {
    try {
      res.status(200).json(await this.authService.obtenerPerfil(req.usuario.id));
    } catch (err) {
      next(err);
    }
  };

  // ------------------------------------------------------------------- OAuth
  iniciarOAuth = (proveedor) => async (req, res, next) => {
    try {
      res.redirect(302, await this.oauthService.iniciar(proveedor, req.query.retorno));
    } catch (err) {
      next(err);
    }
  };

  /** Siempre redirige a la dirección de retorno —la que pidió el cliente si
   *  está permitida, APP_REDIRECT_URL si no— con ?codigo= si salió bien o
   *  con ?error=&mensaje= si no. El JWT nunca viaja en la URL. */
  callbackOAuth = (proveedor) => async (req, res) => {
    // Un navegador puede pedir la página por adelantado (prefetch/prerender).
    // Esa petición no debe gastar el state, que es de un solo uso.
    const proposito = req.get('sec-purpose') || req.get('purpose') || '';
    if (/prefetch|prerender/i.test(proposito)) {
      console.warn(`[OAuth ${proveedor}] callback ignorado (${proposito}): no se consume el state`);
      return res.status(204).end();
    }

    const { code, state, error } = req.query;
    console.log(`[OAuth ${proveedor}] callback recibido: code=${code ? 'sí' : 'no'} ` +
      `state=${state ? 'sí' : 'no'} error=${error || 'no'}`);

    limpiarCallbacksVencidos();
    const clave = typeof state === 'string' ? `${proveedor}:${state}:${code || error || ''}` : null;
    const repetido = clave && callbacksEnCurso.get(clave);
    if (repetido) {
      console.log(`[OAuth ${proveedor}] callback repetido: se reutiliza el resultado del primero`);
      return res.redirect(302, await repetido.promesa);
    }

    const promesa = this.#resolverCallback(proveedor, req.query);
    if (clave) callbacksEnCurso.set(clave, { promesa, expira: Date.now() + VENTANA_REPETIDOS_MS });
    res.redirect(302, await promesa);
  };

  /** Completa el flujo y devuelve la dirección de retorno (nunca lanza) */
  async #resolverCallback(proveedor, query) {
    // Se lee del state, no de la petición: el navegador llega aquí desde el
    // proveedor, que solo nos devuelve lo que le dimos al empezar.
    const destino = new URL(retornoDeState(query.state) || APP_REDIRECT_URL);
    destino.searchParams.set('proveedor', proveedor);
    try {
      const codigo = await this.oauthService.completar(proveedor, query);
      destino.searchParams.set('codigo', codigo);
    } catch (err) {
      const conocido = err instanceof ErrorHttp;
      if (conocido) {
        console.warn(`[OAuth ${proveedor}] ingreso no completado: ${err.motivo || 'proveedor'} - ${err.message}`);
      } else {
        console.error('[OAuth] Error inesperado:', err);
      }
      destino.searchParams.set('error', err.motivo || (conocido ? 'proveedor' : 'interno'));
      destino.searchParams.set(
        'mensaje',
        conocido ? err.message : 'No se pudo completar el ingreso. Intente de nuevo.'
      );
    }
    return destino.toString();
  }

  oauthToken = async (req, res, next) => {
    try {
      const { token, cuenta } = await this.oauthService.canjearCodigo(validarCodigoOAuth(req.body));
      res.status(200).json(this.#respuestaSesion(token, cuenta));
    } catch (err) {
      next(err);
    }
  };

  /** Página de prueba: muestra el código recibido y permite cambiarlo por
   *  el JWT desde el navegador, sin la app. */
  oauthResultado = (req, res) => {
    const { codigo, error, mensaje, proveedor } = req.query;
    const etiqueta = typeof proveedor === 'string' ? escaparHtml(proveedor) : 'el proveedor';

    if (typeof error === 'string') {
      return res.status(400).send(paginaHtml({
        titulo: 'Ingreso no completado',
        contenido: `<h1 class="error">No se completó el ingreso con ${etiqueta}</h1>
          <p>${escaparHtml(typeof mensaje === 'string' ? mensaje : error)}</p>
          <p class="nota">Motivo: <code>${escaparHtml(error)}</code></p>`,
      }));
    }

    if (typeof codigo !== 'string' || !/^[a-f0-9]{64}$/.test(codigo)) {
      return res.status(400).send(paginaHtml({
        titulo: 'Sin código',
        contenido: '<h1 class="error">No se recibió un código válido</h1>',
      }));
    }

    res.status(200).send(paginaHtml({
      titulo: 'Código de OAuth recibido',
      contenido: `<h1 class="ok">Ingreso con ${etiqueta} correcto</h1>
        <p>Código de un solo uso (vence en 5 minutos):</p>
        <pre id="codigo">${codigo}</pre>
        <p>Cámbielo por el JWT con <code>POST /api/auth/oauth/token</code>
           y el cuerpo <code>{ "codigo": "..." }</code>, o con este botón:</p>
        <p><button type="button" id="canjear">Obtener JWT</button></p>
        <pre id="resultado" aria-live="polite" hidden></pre>
        <p class="nota">Página solo para pruebas. En la app, APP_REDIRECT_URL
           apunta a su enlace profundo.</p>`,
      script: `<script>
        document.getElementById('canjear').addEventListener('click', async (e) => {
          e.target.disabled = true;
          const salida = document.getElementById('resultado');
          const r = await fetch(location.pathname.replace(/resultado$/, 'token'), {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ codigo: document.getElementById('codigo').textContent })
          });
          salida.hidden = false;
          salida.textContent = 'HTTP ' + r.status + '\\n' + JSON.stringify(await r.json(), null, 2);
        });
      </script>`,
    }));
  };

  #respuestaSesion(token, cuenta) {
    return {
      mensaje: 'Inicio de sesión exitoso',
      token,
      tipo: 'Bearer',
      expiraEn: JWT_EXPIRES_IN,
      cuenta,
    };
  }
}

module.exports = AuthController;
