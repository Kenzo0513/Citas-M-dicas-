require('dotenv').config();
const express = require('express');
const database = require('./database');
const EventConsumer = require('./EventConsumer');
const NotificacionController = require('./controllers/NotificacionController');

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Inicializar controlador
const notificacionController = new NotificacionController();

// Rutas
app.get('/api/notificaciones', (req, res) => notificacionController.obtenerNotificaciones(req, res));
app.get('/api/notificaciones/:id', (req, res) => notificacionController.obtenerNotificacionPorId(req, res));
app.post('/api/notificaciones', (req, res) => notificacionController.crearNotificacion(req, res));
app.put('/api/notificaciones/:id/marcar-leida', (req, res) => notificacionController.marcarComoLeida(req, res));
app.post('/api/notificaciones/:id/reenviar', (req, res) => notificacionController.reenviarNotificacion(req, res));
app.get('/api/notificaciones/destinatario/:destinatarioId/no-leidas', (req, res) => notificacionController.contarNoLeidas(req, res));
app.get('/health', (req, res) => notificacionController.healthCheck(req, res));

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

// Variable global para el consumidor de eventos
let eventConsumer;

// Inicialización
async function inicializar() {
  try {
    // Conectar a la base de datos
    await database.connect();
    
    // Inicializar el consumidor de eventos
    eventConsumer = new EventConsumer();
    await eventConsumer.connect();
    
    // Iniciar el servidor
    app.listen(PORT, () => {
      console.log(`Microservicio de Notificaciones ejecutándose en puerto ${PORT}`);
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
  if (eventConsumer) {
    await eventConsumer.close();
  }
  await database.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Cerrando servicio...');
  if (eventConsumer) {
    await eventConsumer.close();
  }
  await database.close();
  process.exit(0);
});

inicializar();
