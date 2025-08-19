const NotificacionService = require('../services/NotificacionService');

class NotificacionController {
  constructor() {
    this.notificacionService = new NotificacionService();
  }

  // GET /api/notificaciones - Obtener notificaciones con filtros
  async obtenerNotificaciones(req, res) {
    try {
      const filtros = {
        destinatario_id: req.query.destinatario_id,
        tipo_destinatario: req.query.tipo_destinatario,
        estado: req.query.estado,
        tipo_notificacion: req.query.tipo_notificacion,
        limite: req.query.limite
      };

      // Remover filtros vacíos
      Object.keys(filtros).forEach(key => {
        if (!filtros[key]) delete filtros[key];
      });

      const notificaciones = await this.notificacionService.obtenerNotificaciones(filtros);

      res.json({
        success: true,
        data: notificaciones,
        count: notificaciones.length
      });
    } catch (error) {
      console.error('Error obteniendo notificaciones:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/notificaciones/:id - Obtener notificación específica
  async obtenerNotificacionPorId(req, res) {
    try {
      const notificacionId = req.params.id;
      const notificacion = await this.notificacionService.obtenerNotificacionPorId(notificacionId);

      if (!notificacion) {
        return res.status(404).json({
          success: false,
          message: 'Notificación no encontrada'
        });
      }

      res.json({
        success: true,
        data: notificacion
      });
    } catch (error) {
      console.error('Error obteniendo notificación:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // POST /api/notificaciones - Crear notificación manual
  async crearNotificacion(req, res) {
    try {
      const { 
        destinatario_id, tipo_destinatario, tipo_notificacion, 
        titulo, mensaje, canal, cita_id, metadata 
      } = req.body;

      // Validaciones básicas
      if (!destinatario_id || !tipo_destinatario || !tipo_notificacion || !titulo || !mensaje || !canal) {
        return res.status(400).json({
          success: false,
          message: 'Campos requeridos: destinatario_id, tipo_destinatario, tipo_notificacion, titulo, mensaje, canal'
        });
      }

      const notificacionId = await this.notificacionService.crearNotificacion({
        destinatario_id,
        tipo_destinatario,
        tipo_notificacion,
        titulo,
        mensaje,
        canal,
        cita_id,
        metadata
      });

      res.status(201).json({
        success: true,
        message: 'Notificación creada exitosamente',
        data: { id: notificacionId }
      });
    } catch (error) {
      console.error('Error creando notificación:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // PUT /api/notificaciones/:id/marcar-leida - Marcar notificación como leída
  async marcarComoLeida(req, res) {
    try {
      const notificacionId = req.params.id;

      // Verificar que la notificación existe
      const notificacion = await this.notificacionService.obtenerNotificacionPorId(notificacionId);
      if (!notificacion) {
        return res.status(404).json({
          success: false,
          message: 'Notificación no encontrada'
        });
      }

      await this.notificacionService.marcarComoLeida(notificacionId);

      res.json({
        success: true,
        message: 'Notificación marcada como leída'
      });
    } catch (error) {
      console.error('Error marcando notificación como leída:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // POST /api/notificaciones/:id/reenviar - Reenviar notificación
  async reenviarNotificacion(req, res) {
    try {
      const notificacionId = req.params.id;

      // Verificar que la notificación existe
      const notificacion = await this.notificacionService.obtenerNotificacionPorId(notificacionId);
      if (!notificacion) {
        return res.status(404).json({
          success: false,
          message: 'Notificación no encontrada'
        });
      }

      await this.notificacionService.reenviarNotificacion(notificacionId);

      res.json({
        success: true,
        message: 'Notificación reenviada exitosamente'
      });
    } catch (error) {
      console.error('Error reenviando notificación:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/notificaciones/destinatario/:destinatarioId/no-leidas - Contar notificaciones no leídas
  async contarNoLeidas(req, res) {
    try {
      const destinatarioId = req.params.destinatarioId;
      const { tipo_destinatario } = req.query;

      const filtros = {
        destinatario_id: destinatarioId,
        estado: 'enviada' // Solo las enviadas pueden estar no leídas
      };

      if (tipo_destinatario) {
        filtros.tipo_destinatario = tipo_destinatario;
      }

      const notificaciones = await this.notificacionService.obtenerNotificaciones(filtros);
      const noLeidas = notificaciones.filter(n => !n.fecha_lectura);

      res.json({
        success: true,
        data: {
          total_no_leidas: noLeidas.length,
          notificaciones: noLeidas
        }
      });
    } catch (error) {
      console.error('Error contando notificaciones no leídas:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /health - Health check
  async healthCheck(req, res) {
    res.json({
      status: 'OK',
      service: 'Notificaciones',
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = NotificacionController;
