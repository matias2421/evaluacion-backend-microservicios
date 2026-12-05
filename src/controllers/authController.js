'use strict';

const { APP_REDIRECT_URL, JWT_EXPIRES_IN, PUBLIC_URL } = require('../config/environment');
const {
  validarRegistro,
  validarLogin,
  validarCorreo,
  validarCodigoVerificacion,
  validarTokenEnlace,
  validarCodigoOAuth,
} = require('../utils/validators');
const { ErrorHttp } = require('../utils/errores');
const { destinoPermitido, esEnlaceProfundo, retornoDeState } = require('../utils/retornos');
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
      return res.redirect(302, this.#porDondeVolver(await repetido.promesa));
    }

    const promesa = this.#resolverCallback(proveedor, req.query);
    if (clave) callbacksEnCurso.set(clave, { promesa, expira: Date.now() + VENTANA_REPETIDOS_MS });
    res.redirect(302, this.#porDondeVolver(await promesa));
  };

  /**
   * Chrome no sigue una redirección del servidor hacia un esquema propio
   * (`exp://`, `appmovil://`): se queda cargando, sin error y sin volver a la
   * app. Por eso, cuando la vuelta es un enlace profundo, no se redirige a
   * él directamente: se manda a una página normal `https` de este servicio
   * que sí puede abrirlo, y que además tiene un botón por si el salto
   * automático tampoco funciona.
   *
   * Para una vuelta `http`/`https` —la página de prueba, o la app en el
   * navegador— no cambia nada: se redirige igual que antes.
   */
  #porDondeVolver(destino) {
    if (!esEnlaceProfundo(destino)) return destino;
    return `${PUBLIC_URL}/api/auth/oauth/volver?destino=${encodeURIComponent(destino)}`;
  }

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

  /** Página de prueba: el registro, la verificación y el ingreso por correo
   *  desde el navegador, sin Postman y sin la app. Llama a los mismos
   *  endpoints y muestra el código HTTP y la respuesta tal cual llegan, que
   *  es lo que hace falta para comprobar también los errores controlados. */
  paginaRegistro = (req, res) => {
    res.status(200).send(paginaHtml({
      titulo: 'Registro y verificación',
      contenido: `<h1>Registro y verificación</h1>
        <p>Los tres pasos del ingreso por correo. Cada botón llama al endpoint
           que dice y muestra abajo la respuesta del servidor.</p>

        <fieldset>
          <legend>1 · Crear la cuenta</legend>
          <p class="nota"><code>POST /api/auth/registro</code> — envía el
             código y el enlace con EmailJS al correo que escriba.</p>
          <label for="correo">Correo</label>
          <input id="correo" type="email" autocomplete="email"
                 placeholder="persona@ejemplo.com">
          <label for="nombre">Nombre</label>
          <input id="nombre" type="text" autocomplete="name" placeholder="Nombre y apellido">
          <label for="password">Contraseña</label>
          <input id="password" type="password" autocomplete="new-password"
                 placeholder="Mínimo 8, con mayúscula, minúscula y número">
          <div class="fila"><button type="button" id="btnRegistro">Registrarme</button></div>
        </fieldset>

        <fieldset>
          <legend>2 · Verificar el correo</legend>
          <p class="nota">Escriba el código de 6 dígitos que le llegó, o abra
             el enlace del mensaje. Vence en 15 minutos, admite 5 intentos y
             sirve una sola vez. <code>POST /api/auth/verificar</code></p>
          <label for="codigo">Código</label>
          <input id="codigo" type="text" inputmode="numeric" maxlength="6" placeholder="123456">
          <div class="fila">
            <button type="button" id="btnVerificar">Verificar</button>
            <button type="button" class="secundario" id="btnReenviar">Reenviar el código</button>
          </div>
        </fieldset>

        <fieldset>
          <legend>3 · Entrar</legend>
          <p class="nota">Con la cuenta ya verificada devuelve el JWT.
             Sin verificar responde 403, y con la clave errada 401.
             <code>POST /api/auth/login</code></p>
          <div class="fila"><button type="button" id="btnLogin">Entrar</button></div>
        </fieldset>

        <h2>Respuesta del servidor</h2>
        <pre id="salida" aria-live="polite">Todavía no se ha enviado nada.</pre>

        <p class="nota">Página solo para pruebas. La aplicación móvil usa
           estos mismos endpoints.</p>`,
      script: `<script>
        const base = '/api/auth';
        const salida = document.getElementById('salida');
        const dato = (id) => document.getElementById(id).value.trim();

        async function llamar(ruta, cuerpo, boton) {
          boton.disabled = true;
          salida.textContent = 'Enviando a ' + ruta + '…';
          try {
            const r = await fetch(base + ruta, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(cuerpo)
            });
            const texto = await r.text();
            let cuerpoLegible = texto;
            try { cuerpoLegible = JSON.stringify(JSON.parse(texto), null, 2); } catch {}
            salida.textContent = 'POST ' + ruta + '\\nHTTP ' + r.status + '\\n\\n' + cuerpoLegible;
          } catch (err) {
            salida.textContent = 'No se pudo llamar al servicio: ' + err.message;
          } finally {
            boton.disabled = false;
          }
        }

        document.getElementById('btnRegistro').addEventListener('click', (e) =>
          llamar('/registro', { correo: dato('correo'), nombre: dato('nombre'),
                                password: dato('password') }, e.target));

        document.getElementById('btnVerificar').addEventListener('click', (e) =>
          llamar('/verificar', { correo: dato('correo'), codigo: dato('codigo') }, e.target));

        document.getElementById('btnReenviar').addEventListener('click', (e) =>
          llamar('/reenviar-verificacion', { correo: dato('correo') }, e.target));

        document.getElementById('btnLogin').addEventListener('click', (e) =>
          llamar('/login', { correo: dato('correo'), password: dato('password') }, e.target));
      </script>`,
    }));
  };

  /**
   * Página puente: la ve quien vuelve a una app, un instante, mientras el
   * teléfono cambia del navegador a la app. Intenta el salto sola y, si el
   * navegador no la deja, deja el botón a la vista. El código de un solo uso
   * viaja en `destino` igual que viajaría en la redirección directa.
   */
  paginaVolver = (req, res) => {
    const destino = destinoPermitido(req.query.destino);

    if (!destino) {
      return res.status(400).send(paginaHtml({
        titulo: 'Dirección de vuelta no válida',
        contenido: `<h1 class="error">No se puede volver a esa dirección</h1>
          <p>La dirección de vuelta no está entre las permitidas por este
             servicio.</p>`,
      }));
    }

    const seguro = escaparHtml(destino);
    res.status(200).send(paginaHtml({
      titulo: 'Volviendo a la app',
      contenido: `<h1 class="ok">Ingreso correcto</h1>
        <p>Volviendo a la aplicación…</p>
        <p><a id="volver" href="${seguro}"><button type="button">Abrir la aplicación</button></a></p>
        <p class="nota">Si no vuelve sola, toque el botón. Puede cerrar esta
           pestaña cuando la app se abra.</p>`,
      script: `<script>
        // Algunos navegadores sólo abren un esquema propio si el salto nace
        // de la página, no de una redirección del servidor; y otros sólo si
        // lo toca la persona. Se intenta lo primero y queda lo segundo.
        setTimeout(function () {
          window.location.href = document.getElementById('volver').href;
        }, 100);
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
