require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// URLs de microservicios desde variables de entorno
const AGENDAMIENTO_SERVICE = process.env.AGENDAMIENTO_SERVICE || 'http://localhost:3001';
const MEDICOS_SERVICE = process.env.MEDICOS_SERVICE || 'http://localhost:3002';
const PACIENTES_SERVICE = process.env.PACIENTES_SERVICE || 'http://localhost:3003';
const NOTIFICACIONES_SERVICE = process.env.NOTIFICACIONES_SERVICE || 'http://localhost:3004';

// Middleware para logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Rutas de Agendamiento
app.use('/api/citas', async (req, res) => {
  try {
    const response = await axios({
      method: req.method,
      url: `${AGENDAMIENTO_SERVICE}/api/citas${req.url}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error en servicio de agendamiento:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Error en servicio de agendamiento',
      message: error.response?.data?.message || error.message
    });
  }
});

// Rutas de Médicos
app.use('/api/medicos', async (req, res) => {
  try {
    const response = await axios({
      method: req.method,
      url: `${MEDICOS_SERVICE}/api/medicos${req.url}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error en servicio de médicos:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Error en servicio de médicos',
      message: error.response?.data?.message || error.message
    });
  }
});

// Rutas de Pacientes
app.use('/api/pacientes', async (req, res) => {
  try {
    const response = await axios({
      method: req.method,
      url: `${PACIENTES_SERVICE}/api/pacientes${req.url}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error en servicio de pacientes:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Error en servicio de pacientes',
      message: error.response?.data?.message || error.message
    });
  }
});

// Rutas de Notificaciones
app.use('/api/notificaciones', async (req, res) => {
  try {
    const response = await axios({
      method: req.method,
      url: `${NOTIFICACIONES_SERVICE}/api/notificaciones${req.url}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error en servicio de notificaciones:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Error en servicio de notificaciones',
      message: error.response?.data?.message || error.message
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores
app.use((error, req, res, next) => {
  console.error('Error no manejado:', error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`API Gateway ejecutándose en puerto ${PORT}`);
  console.log(`Agendamiento Service: ${AGENDAMIENTO_SERVICE}`);
  console.log(`Médicos Service: ${MEDICOS_SERVICE}`);
  console.log(`Pacientes Service: ${PACIENTES_SERVICE}`);
  console.log(`Notificaciones Service: ${NOTIFICACIONES_SERVICE}`);
});
