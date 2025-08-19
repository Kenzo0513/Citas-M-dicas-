require('dotenv').config();
const express = require('express');
const database = require('./database');
const PacienteController = require('./controllers/PacienteController');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Inicializar controlador
const pacienteController = new PacienteController();

// Rutas
app.post('/api/pacientes', (req, res) => pacienteController.crearPaciente(req, res));
app.get('/api/pacientes', (req, res) => pacienteController.obtenerPacientes(req, res));
app.get('/api/pacientes/:id', (req, res) => pacienteController.obtenerPacientePorId(req, res));
app.put('/api/pacientes/:id', (req, res) => pacienteController.actualizarPaciente(req, res));
app.delete('/api/pacientes/:id', (req, res) => pacienteController.desactivarPaciente(req, res));
app.get('/api/pacientes/:id/historial', (req, res) => pacienteController.obtenerHistorialMedico(req, res));
app.post('/api/pacientes/:id/historial', (req, res) => pacienteController.actualizarHistorialMedico(req, res));
app.get('/health', (req, res) => pacienteController.healthCheck(req, res));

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
      console.log(`Microservicio de Pacientes ejecutándose en puerto ${PORT}`);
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
