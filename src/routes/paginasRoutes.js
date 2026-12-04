'use strict';

/**
 * Las tres páginas que Google exige para publicar la pantalla de
 * consentimiento: una página de inicio, una política de privacidad y unas
 * condiciones del servicio, las tres en el dominio autorizado.
 *
 * Mientras la app está en modo Prueba, solo entran las cuentas de la lista de
 * usuarios de prueba; publicada, entra cualquier cuenta de Google. Como el
 * servicio solo pide los permisos básicos (openid, email, profile), que no
 * son sensibles, publicarla no exige verificación.
 *
 * Son páginas informativas y honestas: esto es un trabajo académico, guarda
 * el correo y el nombre, y no comparte nada con terceros. No se inventan
 * compromisos que el servicio no cumple.
 */

const express = require('express');
const { paginaHtml } = require('../utils/html');

const ACTUALIZADO = '4 de diciembre de 2026';

function crearRutasPaginas() {
  const router = express.Router();

  router.get('/inicio', (req, res) => {
    res.type('html').send(paginaHtml({
      titulo: 'Microservicios · Servicio de autenticación',
      contenido: `
        <h1>Microservicios · Servicio de autenticación</h1>
        <p>Este servicio resuelve el ingreso de una aplicación de gestión de
           personal: registro con verificación por correo, inicio de sesión
           con contraseña e ingreso con Google y con Facebook. Entrega un
           token JWT que los otros dos servicios del sistema aceptan.</p>
        <p>Es un <strong>trabajo académico</strong> del programa Análisis y
           Desarrollo de Software del SENA (ficha 3406211). No es un producto
           comercial y los datos de personas que contiene son ficticios.</p>
        <p>Código y documentación:
           <a href="https://github.com/matias2421/evaluacion-backend-microservicios">github.com/matias2421/evaluacion-backend-microservicios</a></p>
        <p class="nota">
          <a href="/privacidad">Política de privacidad</a> ·
          <a href="/terminos">Condiciones del servicio</a>
        </p>`,
    }));
  });

  router.get('/privacidad', (req, res) => {
    res.type('html').send(paginaHtml({
      titulo: 'Política de privacidad',
      contenido: `
        <h1>Política de privacidad</h1>
        <p class="nota">Actualizada el ${ACTUALIZADO}.</p>

        <h2>Qué datos se guardan</h2>
        <p>Al crear una cuenta se guardan su <strong>correo electrónico</strong>
           y su <strong>nombre</strong>. Si entra con contraseña, se guarda un
           resumen criptográfico de ella (scrypt con sal), nunca la contraseña
           en sí. Si entra con Google o con Facebook, se guarda además el
           identificador que ese proveedor asigna a su cuenta, para reconocerlo
           la próxima vez.</p>

        <h2>Para qué se usan</h2>
        <p>Únicamente para identificarlo dentro de la aplicación y para
           enviarle el correo de verificación de su cuenta. No se usan para
           publicidad, no se analizan y no se cruzan con ninguna otra fuente.</p>

        <h2>Con quién se comparten</h2>
        <p>Con nadie. Los datos se guardan en una base de datos PostgreSQL
           alojada en Supabase y el envío del correo de verificación se hace a
           través de EmailJS, que recibe su dirección solo para entregarle ese
           mensaje. No se venden ni se ceden a terceros.</p>

        <h2>Qué permisos se piden a Google y a Facebook</h2>
        <p>Solo los básicos de identidad: su identificador, su nombre y su
           correo electrónico. No se pide acceso a sus contactos, archivos,
           publicaciones ni a ningún otro dato de su cuenta.</p>

        <h2>Cuánto tiempo se conservan</h2>
        <p>Mientras exista la cuenta. Los códigos de verificación y los
           códigos de un solo uso del ingreso con proveedores vencen en
           minutos y se guardan como resumen, nunca en claro.</p>

        <h2>Cómo borrar su cuenta</h2>
        <p>Escriba a <a href="mailto:josematiasa54@gmail.com">josematiasa54@gmail.com</a>
           y se eliminará junto con sus datos.</p>

        <p class="nota"><a href="/inicio">Volver al inicio</a></p>`,
    }));
  });

  router.get('/terminos', (req, res) => {
    res.type('html').send(paginaHtml({
      titulo: 'Condiciones del servicio',
      contenido: `
        <h1>Condiciones del servicio</h1>
        <p class="nota">Actualizadas el ${ACTUALIZADO}.</p>

        <h2>Qué es esto</h2>
        <p>Un trabajo académico, hecho para una evaluación del programa
           Análisis y Desarrollo de Software del SENA. Se ofrece
           <strong>tal cual está</strong>, sin garantía de disponibilidad ni
           de conservación de los datos: corre en un plan gratuito que puede
           apagarse, reiniciarse o dejar de existir sin aviso.</p>

        <h2>Uso aceptable</h2>
        <p>Use el servicio solo con datos de prueba. No cargue información
           personal real de terceros, ni la use para nada que no sea conocer o
           evaluar este trabajo. No intente acceder a cuentas ajenas ni
           interferir con el funcionamiento del servicio.</p>

        <h2>Responsabilidad</h2>
        <p>El autor no se hace responsable de pérdidas de datos ni de
           interrupciones del servicio. Puede cambiarlo o retirarlo en
           cualquier momento.</p>

        <h2>Contacto</h2>
        <p><a href="mailto:josematiasa54@gmail.com">josematiasa54@gmail.com</a></p>

        <p class="nota"><a href="/inicio">Volver al inicio</a></p>`,
    }));
  });

  return router;
}

module.exports = crearRutasPaginas;
