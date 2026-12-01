'use strict';

const { bus, EVENTOS } = require('./busEventos');
const { enviarCorreoVerificacion } = require('../utils/emailjs');

/**
 * Suscriptores del bus de eventos (patrón Observer).
 * Se registran una sola vez, al arrancar el servicio (ver index.js).
 */

let registrados = false;

function registrarSuscriptores() {
  if (registrados) return;
  registrados = true;

  // 1. Enviar el correo con el código y el enlace de verificación
  bus.suscribir(EVENTOS.VERIFICACION_SOLICITADA, async (datos) => {
    const resultado = await enviarCorreoVerificacion(datos);
    return { tipo: 'correo', ...resultado };
  });

  // 2. Auditoría en el log del servidor (sin códigos ni contraseñas)
  const auditar = (evento) => async ({ cuentaId, metodo }) => {
    const extra = metodo ? ` metodo=${metodo}` : '';
    console.log(`[evento] ${evento} cuenta=${cuentaId}${extra}`);
    return { tipo: 'auditoria', exito: true };
  };
  bus.suscribir(EVENTOS.VERIFICACION_SOLICITADA, auditar(EVENTOS.VERIFICACION_SOLICITADA));
  bus.suscribir(EVENTOS.CUENTA_VERIFICADA, auditar(EVENTOS.CUENTA_VERIFICADA));
  bus.suscribir(EVENTOS.INGRESO_EXITOSO, auditar(EVENTOS.INGRESO_EXITOSO));
}

module.exports = { registrarSuscriptores };
