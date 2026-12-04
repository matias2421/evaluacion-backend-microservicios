'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = require('./config/environment');
const express = require('express');
const cors = require('cors');
const { sql } = require('./config/database');
const { registrarSuscriptores } = require('./eventos/suscriptores');
const AuthService = require('./services/authService');
const OAuthService = require('./services/oauthService');
const AuthController = require('./controllers/authController');
const crearRutasAuth = require('./routes/authRoutes');
const crearRutasPaginas = require('./routes/paginasRoutes');
const errorHandler = require('./middleware/errorHandler');
const { ErrorHttp } = require('./utils/errores');

registrarSuscriptores();

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json({ limit: '20kb' }));

// Salud: confirma que el servicio está activo
app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-autenticacion',
    estado: 'activo',
    mensaje: 'Servicio de autenticación en funcionamiento',
  });
});

// Página de inicio, privacidad y términos: las exige Google para publicar
// la pantalla de consentimiento
app.use('/', crearRutasPaginas());

// Composición: rutas -> controlador -> services
const controlador = new AuthController(new AuthService(), new OAuthService());
app.use('/api/auth', crearRutasAuth(controlador));

app.use((req, res, next) => {
  next(new ErrorHttp(404, `Ruta no encontrada: ${req.method} ${req.path}`));
});
app.use(errorHandler);

process.on('unhandledRejection', (motivo) => {
  console.error('[unhandledRejection]', motivo);
});

async function iniciar() {
  try {
    await sql`SELECT 1`;
    console.log('Conexión a Supabase exitosa (esquema authentication)');
  } catch (err) {
    console.error('No se pudo conectar a Supabase:', err.message);
  }
  app.listen(config.PORT, () => {
    console.log(`srv-autenticacion escuchando en el puerto ${config.PORT}`);
  });
}

if (require.main === module) iniciar();

module.exports = app;
