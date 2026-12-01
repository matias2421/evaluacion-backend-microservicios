'use strict';

/** Controlador de reportes: solo HTTP */
class ReporteController {
  constructor(reporteService) {
    this.servicio = reporteService;
  }

  personas = async (req, res, next) => {
    try {
      const { buffer, nombreArchivo } = await this.servicio.generarReportePersonas({
        token: req.token,
        correoSolicitante: req.usuario.correo,
      });
      res.status(200).set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
        'Content-Length': buffer.length,
        'Cache-Control': 'no-store',
      });
      res.end(buffer);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = ReporteController;
