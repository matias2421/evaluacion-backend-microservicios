'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = require('./config/environment');
const express = require('express');
const cors = require('cors');
const ClienteGestion = require('./clientes/clienteGestion');
const ReporteService = require('./services/reporteService');
const ReporteController = require('./controllers/reporteController');
const crearRutasReportes = require('./routes/reporteRoutes');
const errorHandler = require('./middleware/errorHandler');
const { ErrorHttp } = require('./utils/errores');

const app = express();
app.disable('x-powered-by');
// Content-Disposition visible para clientes web (nombre del archivo)
app.use(cors({ origin: config.CORS_ORIGIN, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '10kb' }));

// Salud: confirma que el servicio está activo
app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-reportes',
    estado: 'activo',
    mensaje: 'Servicio de reportes en funcionamiento',
  });
});

// Composición: rutas -> controlador -> service (fachada) -> cliente de gestión
const clienteGestion = new ClienteGestion({
  baseUrl: config.GESTION_URL,
  tiempoLimiteMs: config.GESTION_TIMEOUT_MS,
  reintentos: config.GESTION_REINTENTOS,
});
const controlador = new ReporteController(new ReporteService({ clienteGestion }));
app.use('/api/reportes', crearRutasReportes(controlador));

app.use((req, res, next) => {
  next(new ErrorHttp(404, `Ruta no encontrada: ${req.method} ${req.path}`));
});
app.use(errorHandler);

process.on('unhandledRejection', (motivo) => {
  console.error('[unhandledRejection]', motivo);
});

if (require.main === module) {
  app.listen(config.PORT, () => {
    console.log(`srv-reportes escuchando en el puerto ${config.PORT} (gestión: ${config.GESTION_URL})`);
  });
}

module.exports = app;
