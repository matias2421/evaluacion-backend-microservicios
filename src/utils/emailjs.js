'use strict';

const emailjs = require('@emailjs/nodejs');
const { EMAILJS } = require('../config/environment');

const TIEMPO_LIMITE_MS = 10000;

/**
 * Envía el correo de verificación con EmailJS desde el backend.
 * La plantilla de EmailJS debe usar estas variables:
 *   {{to_email}} (en el campo "To Email"), {{nombre}}, {{codigo}},
 *   {{enlace}} y {{minutos}}.
 * Nunca lanza: devuelve { exito, error } para que quien llama decida.
 */
async function enviarCorreoVerificacion({ correo, nombre, codigo, enlace }) {
  const parametros = {
    to_email: correo,
    nombre: nombre || 'Usuario',
    codigo,
    enlace,
    minutos: 15,
  };

  let temporizador;
  try {
    const limite = new Promise((_, rechazar) => {
      temporizador = setTimeout(
        () => rechazar(new Error('EmailJS no respondió a tiempo')),
        TIEMPO_LIMITE_MS
      );
    });
    const respuesta = await Promise.race([
      emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, parametros, {
        publicKey: EMAILJS.publicKey,
        privateKey: EMAILJS.privateKey,
      }),
      limite,
    ]);
    return { exito: true, status: respuesta.status };
  } catch (err) {
    // EmailJS rechaza con { status, text } en lugar de un Error
    const detalle = err?.text || err?.message || String(err);
    console.error(`[EmailJS] No se pudo enviar el correo (${err?.status ?? '-'}): ${detalle}`);
    return { exito: false, error: detalle };
  } finally {
    clearTimeout(temporizador);
  }
}

module.exports = { enviarCorreoVerificacion };
