// Cliente HTTP de la app.
//
// Hay dos servicios distintos (autenticación y gestión de personal), así que
// hay dos instancias de axios con su propia dirección base. Las dos comparten
// el mismo token: autenticación lo firma y gestión lo verifica.

import axios from 'axios';

const AUTH_URL = process.env.EXPO_PUBLIC_AUTH_URL;
const GESTION_URL = process.env.EXPO_PUBLIC_GESTION_URL;
const REPORTES_URL = process.env.EXPO_PUBLIC_REPORTES_URL;

// Los servicios del plan gratuito de Render se duermen tras 15 minutos sin
// tráfico y tardan cerca de un minuto en despertar: por eso la espera es larga.
const ESPERA_MS = 70000;

let tokenActual = null;
let avisarSesionCaducada = null;

/** Guarda el token que se enviará en las siguientes peticiones. */
export function fijarToken(token) {
  tokenActual = token || null;
}

/** El token de la sesión abierta, para quien no use axios (la descarga del PDF). */
export function obtenerToken() {
  return tokenActual;
}

/** Registra a quién avisar cuando el servidor responda 401. */
export function alCaducarSesion(funcion) {
  avisarSesionCaducada = funcion;
}

/**
 * Error normalizado de la API. Los tres servicios responden los fallos con el
 * mismo formato: { "error": "mensaje", "detalles": [ { campo, mensaje } ] }.
 */
export class ErrorApi extends Error {
  constructor(fallo) {
    const datos = fallo?.response?.data;
    super(datos?.error || mensajeDeRed(fallo));
    this.name = 'ErrorApi';
    this.estado = fallo?.response?.status ?? 0;
    this.detalles = Array.isArray(datos?.detalles) ? datos.detalles : [];
  }

  /** Los campos que fallaron, listos para mostrar debajo del mensaje. */
  get textoDetalles() {
    return this.detalles
      .map((d) => `• ${d.campo}: ${d.mensaje}`)
      .join('\n');
  }
}

function mensajeDeRed(fallo) {
  if (fallo?.code === 'ECONNABORTED') {
    return 'El servidor tardó demasiado en responder. Si estaba dormido, vuelva a intentarlo en un minuto.';
  }
  if (!fallo?.response) {
    return 'No se pudo conectar con el servidor. Revise su conexión a internet.';
  }
  return 'Ocurrió un error inesperado.';
}

function crearInstancia(baseURL) {
  const instancia = axios.create({
    baseURL,
    timeout: ESPERA_MS,
    headers: { 'Content-Type': 'application/json' },
  });

  // Antes de cada petición: pegarle el token si hay sesión abierta.
  instancia.interceptors.request.use((config) => {
    if (tokenActual) {
      config.headers.Authorization = `Bearer ${tokenActual}`;
    }
    return config;
  });

  // Después de cada respuesta: traducir el fallo y cerrar la sesión si el
  // token dejó de servir.
  instancia.interceptors.response.use(
    (respuesta) => respuesta,
    (fallo) => {
      if (fallo?.response?.status === 401 && tokenActual && avisarSesionCaducada) {
        avisarSesionCaducada();
      }
      return Promise.reject(new ErrorApi(fallo));
    }
  );

  return instancia;
}

export const apiAuth = crearInstancia(AUTH_URL);
export const apiGestion = crearInstancia(GESTION_URL);

export const direcciones = { AUTH_URL, GESTION_URL, REPORTES_URL };

/**
 * Despierta los servicios sin esperar respuesta.
 *
 * En el plan gratuito de Render un servicio se apaga tras 15 minutos sin
 * tráfico y tarda cerca de un minuto en volver. Si esa espera ocurre cuando
 * la persona ya pulsó «Entrar con Google», la vive como una página en blanco
 * dentro del navegador, sin nada que le diga que no se colgó.
 *
 * Llamando a la raíz de cada servicio en cuanto se abre la pantalla de
 * ingreso, el minuto se consume mientras escribe el correo. No devuelve nada
 * ni lanza errores: si falla, lo único que pasa es que no se adelantó trabajo.
 */
export function despertarServicios() {
  for (const url of [AUTH_URL, GESTION_URL]) {
    if (!url) continue;
    axios.get(url, { timeout: ESPERA_MS }).catch(() => {});
  }
}
