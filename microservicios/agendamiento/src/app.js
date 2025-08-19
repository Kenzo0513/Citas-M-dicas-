require('dotenv').config();
const express = require('express');
const database = require('./database');
const eventBus = require('./eventBus');
const CitaController = require('./controllers/CitaController');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Inicializar controlador
const citaController = new CitaController();

// Rutas
app.post('/api/citas', (req, res) => citaController.agendarCita(req, res));
app.put('/api/citas/:id', (req, res) => citaController.modificarCita(req, res));
app.delete('/api/citas/:id', (req, res) => citaController.cancelarCita(req, res));
app.get('/api/citas', (req, res) => citaController.consultarCitas(req, res));
app.get('/api/citas/:id', (req, res) => citaController.consultarCitaPorId(req, res));
app.get('/api/citas/paciente/:pacienteId', (req, res) => citaController.consultarCitasPorPaciente(req, res));
app.get('/api/citas/medico/:medicoId', (req, res) => citaController.consultarCitasPorMedico(req, res));
app.get('/health', (req, res) => citaController.healthCheck(req, res));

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
    // Conectar a la base de datos
    await database.connect();
    
    // Conectar al bus de eventos
    await eventBus.connect();
    
    // Iniciar el servidor
    app.listen(PORT, () => {
      console.log(`Microservicio de Agendamiento ejecutándose en puerto ${PORT}`);
      console.log(`Conectado a base de datos: ${process.env.DB_HOST || 'localhost'}`);
      console.log(`RabbitMQ URL: ${process.env.RABBITMQ_URL || 'amqp://localhost'}`);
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
  await eventBus.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Cerrando servicio...');
  await database.close();
  await eventBus.close();
  process.exit(0);
});

inicializar();
