'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = require('./config/environment');
const express = require('express');
const cors = require('cors');
const { sql } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { ErrorHttp } = require('./utils/errores');

const UsuarioService = require('./services/usuarioService');
const TelefonoService = require('./services/telefonoService');
const RedSocialService = require('./services/redSocialService');
const PerfilSocialService = require('./services/perfilSocialService');
const UsuarioController = require('./controllers/usuarioController');
const TelefonoController = require('./controllers/telefonoController');
const RedSocialController = require('./controllers/redSocialController');
const PerfilSocialController = require('./controllers/perfilSocialController');
const crearRutasUsuarios = require('./routes/usuarioRoutes');
const crearRutasTelefonos = require('./routes/telefonoRoutes');
const crearRutasRedes = require('./routes/redSocialRoutes');
const crearRutasPerfiles = require('./routes/perfilSocialRoutes');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json({ limit: '50kb' }));

// Salud: confirma que el servicio está activo
app.get('/', (req, res) => {
  res.json({
    servicio: 'srv-gestion',
    estado: 'activo',
    mensaje: 'Servicio de gestión de personal en funcionamiento',
  });
});

// Composición: rutas -> controladores -> services
app.use('/api/usuarios',
  crearRutasUsuarios(new UsuarioController(new UsuarioService())));
app.use('/api/telefonos',
  crearRutasTelefonos(new TelefonoController(new TelefonoService())));
app.use('/api/redes-sociales',
  crearRutasRedes(new RedSocialController(new RedSocialService())));
app.use('/api/perfiles-sociales',
  crearRutasPerfiles(new PerfilSocialController(new PerfilSocialService())));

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
    console.log('Conexión a Supabase exitosa (esquema personal_management)');
  } catch (err) {
    console.error('No se pudo conectar a Supabase:', err.message);
  }
  app.listen(config.PORT, () => {
    console.log(`srv-gestion escuchando en el puerto ${config.PORT}`);
  });
}

if (require.main === module) iniciar();

module.exports = app;
