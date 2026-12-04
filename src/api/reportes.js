// Descarga del reporte en PDF (tercer microservicio).
//
// El servicio de reportes no toca la base de datos: le pide los datos a
// gestión reenviando el mismo token, dibuja el PDF y lo devuelve como
// application/pdf. Por eso la petición necesita la cabecera Authorization, y
// no sirve con abrir la dirección en el navegador.
//
// Aquí se usa `fetch` en vez de axios porque la respuesta es un archivo
// binario, no JSON. El guardado se bifurca por plataforma: `expo-file-system`
// no existe en navegador, y en navegador tampoco hace falta.

import { Platform } from 'react-native';
import { direcciones, obtenerToken } from './cliente';

const RUTA = '/api/reportes/personas';

/** El mismo nombre que propone el servicio en su Content-Disposition. */
export function nombreDelReporte(fecha = new Date()) {
  const dia = fecha.toISOString().slice(0, 10);
  return `reporte_personas_${dia}.pdf`;
}

/** Fallo de la descarga, con el mismo aspecto que ErrorApi. */
export class ErrorReporte extends Error {
  constructor(mensaje, estado) {
    super(mensaje);
    this.name = 'ErrorReporte';
    this.estado = estado ?? 0;
    this.detalles = [];
  }

  get textoDetalles() {
    return '';
  }
}

/** Pide el PDF al servicio. Lanza ErrorReporte si no llega. */
async function pedirPdf() {
  let respuesta;
  try {
    respuesta = await fetch(`${direcciones.REPORTES_URL}${RUTA}`, {
      headers: { Authorization: `Bearer ${obtenerToken()}` },
    });
  } catch {
    throw new ErrorReporte(
      'No se pudo conectar con el servicio de reportes. Si estaba dormido, vuelva a intentarlo en un minuto.'
    );
  }

  if (!respuesta.ok) {
    // Cuando falla, el servicio responde JSON: { error, detalles }. El 502 y
    // el 503 significan que gestión no contestó.
    let mensaje = 'No se pudo generar el reporte.';
    try {
      const cuerpo = await respuesta.json();
      if (cuerpo?.error) mensaje = cuerpo.error;
    } catch {
      // La respuesta no era JSON: nos quedamos con el mensaje de arriba.
    }
    throw new ErrorReporte(mensaje, respuesta.status);
  }

  return respuesta;
}

/**
 * Descarga el reporte y lo deja a mano:
 * - en navegador, lo guarda como descarga del navegador;
 * - en el teléfono, lo escribe en la caché y abre el visor del sistema (o la
 *   hoja de compartir, si el visor no está disponible).
 *
 * Devuelve un texto corto para contarle al usuario qué pasó.
 */
export async function descargarReportePersonas() {
  const respuesta = await pedirPdf();
  const nombre = nombreDelReporte();

  if (Platform.OS === 'web') {
    const contenido = await respuesta.blob();
    const url = URL.createObjectURL(contenido);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
    return `El PDF se descargó como ${nombre}.`;
  }

  // En el teléfono: escribir el archivo y abrirlo.
  const { File, Paths } = require('expo-file-system');
  const Sharing = require('expo-sharing');

  const datos = new Uint8Array(await respuesta.arrayBuffer());
  const archivo = new File(Paths.cache, nombre);
  if (archivo.exists) archivo.delete();
  archivo.create();
  archivo.write(datos);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(archivo.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Reporte de personal',
      UTI: 'com.adobe.pdf',
    });
    return `El PDF se guardó como ${nombre}.`;
  }

  return `El PDF se guardó en ${archivo.uri}.`;
}
