'use strict';

const { dibujarReportePersonas } = require('../pdf/reportePersonasPdf');

const ZONA = 'America/Bogota';
const formatoFechaHora = new Intl.DateTimeFormat('es-CO', {
  timeZone: ZONA,
  dateStyle: 'long',
  timeStyle: 'medium',
});
const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }); // AAAA-MM-DD

const comparar = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'es', { sensitivity: 'base' });

/**
 * Patrón Facade: generarReportePersonas() es la única puerta de entrada.
 * Por dentro coordina tres subsistemas que el controlador no conoce:
 *   1. consultar  -> ClienteGestion (HTTP con reintentos y tiempo límite)
 *   2. organizar  -> ordena personas y perfiles, normaliza listas vacías
 *   3. dibujar    -> pdfkit (pdf/reportePersonasPdf.js)
 */
class ReporteService {
  constructor({ clienteGestion }) {
    this.clienteGestion = clienteGestion;
  }

  async generarReportePersonas({ token, correoSolicitante }) {
    const personas = await this.clienteGestion.obtenerPersonasConDetalle(token);
    const organizadas = this.#organizar(personas);

    const ahora = new Date();
    const buffer = await dibujarReportePersonas({
      personas: organizadas,
      correoSolicitante,
      fechaHora: formatoFechaHora.format(ahora),
      generadoEn: ahora,
    });
    return { buffer, nombreArchivo: `reporte_personas_${formatoDia.format(ahora)}.pdf` };
  }

  /** Orden alfabético por apellidos y nombre; perfiles por red */
  #organizar(personas) {
    return personas
      .map((p) => ({
        ...p,
        telefonos: Array.isArray(p.telefonos) ? p.telefonos : [],
        perfilesSociales: (Array.isArray(p.perfilesSociales) ? p.perfilesSociales : [])
          .slice()
          .sort((a, b) => comparar(a.redSocial?.nombre, b.redSocial?.nombre)),
      }))
      .sort((a, b) =>
        comparar(a.primerApellido, b.primerApellido) ||
        comparar(a.segundoApellido, b.segundoApellido) ||
        comparar(a.primerNombre, b.primerNombre));
  }
}

module.exports = ReporteService;
