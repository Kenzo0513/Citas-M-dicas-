require('dotenv').config();
const express = require('express');
const database = require('./database');
const MedicoController = require('./controllers/MedicoController');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Inicializar controlador
const medicoController = new MedicoController();

// Rutas
app.post('/api/medicos', (req, res) => medicoController.crearMedico(req, res));
app.get('/api/medicos', (req, res) => medicoController.obtenerMedicos(req, res));
app.get('/api/medicos/:id', (req, res) => medicoController.obtenerMedicoPorId(req, res));
app.put('/api/medicos/:id', (req, res) => medicoController.actualizarMedico(req, res));
app.delete('/api/medicos/:id', (req, res) => medicoController.desactivarMedico(req, res));
app.get('/api/medicos/:id/disponibilidad', (req, res) => medicoController.verificarDisponibilidad(req, res));
app.get('/api/medicos/:id/horarios', (req, res) => medicoController.obtenerHorarios(req, res));
app.post('/api/medicos/:id/horarios', (req, res) => medicoController.crearHorario(req, res));
app.get('/health', (req, res) => medicoController.healthCheck(req, res));

// Manejo de errores
app.use((error, req, res, next) => {
  console.error('Error no manejado:', error);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor'
  });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada'
  });
});

// Inicialización
async function inicializar() {
  try {
    await database.connect();
    
    app.listen(PORT, () => {
      console.log(`Microservicio de Médicos ejecutándose en puerto ${PORT}`);
      console.log(`Conectado a base de datos: ${process.env.DB_HOST || 'localhost'}`);
    });
  } catch (error) {
    console.error('Error inicializando el servicio:', error);
    process.exit(1);
  }
}

// Manejo de cierre graceful
process.on('SIGTERM', async () => {
  console.log('Cerrando servicio...');
  await database.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Cerrando servicio...');
  await database.close();
  process.exit(0);
});

inicializar();
