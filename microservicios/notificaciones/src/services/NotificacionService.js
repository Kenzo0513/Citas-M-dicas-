const database = require('../database');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');

class NotificacionService {
  async crearNotificacion(datos) {
    try {
      const notificacionId = uuidv4();
      
      const query = `
        INSERT INTO notificaciones (
          id, destinatario_id, tipo_destinatario, tipo_notificacion, 
          titulo, mensaje, canal, cita_id, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await database.getPool().execute(query, [
        notificacionId,
        datos.destinatario_id,
        datos.tipo_destinatario,
        datos.tipo_notificacion,
        datos.titulo,
        datos.mensaje,
        datos.canal,
        datos.cita_id,
        datos.metadata ? JSON.stringify(datos.metadata) : null
      ]);

      console.log(`Notificación creada: ${notificacionId}`);

      // Intentar enviar inmediatamente
      await this.enviarNotificacion(notificacionId);

      return notificacionId;
    } catch (error) {
      console.error('Error creando notificación:', error);
      throw error;
    }
  }

  async enviarNotificacion(notificacionId) {
    try {
      // Obtener la notificación
      const query = 'SELECT * FROM notificaciones WHERE id = ?';
      const [rows] = await database.getPool().execute(query, [notificacionId]);

      if (rows.length === 0) {
        throw new Error('Notificación no encontrada');
      }

      const notificacion = rows[0];

      if (notificacion.estado !== 'pendiente') {
        console.log(`Notificación ${notificacionId} ya procesada`);
        return;
      }

      // Obtener información del destinatario
      const destinatario = await this.obtenerDatosDestinatario(
        notificacion.destinatario_id, 
        notificacion.tipo_destinatario
      );

      if (!destinatario) {
        console.warn(`Destinatario no encontrado: ${notificacion.destinatario_id}`);
        await this.marcarComoFallida(notificacionId, 'Destinatario no encontrado');
        return;
      }

      // Enviar según el canal
      let resultado;
      switch (notificacion.canal) {
        case 'email':
          resultado = await this.enviarEmail(notificacion, destinatario);
          break;
        case 'sms':
          resultado = await this.enviarSMS(notificacion, destinatario);
          break;
        case 'sistema':
          resultado = await this.enviarNotificacionSistema(notificacion, destinatario);
          break;
        default:
          throw new Error(`Canal no soportado: ${notificacion.canal}`);
      }

      if (resultado.exitoso) {
        await this.marcarComoEnviada(notificacionId);
        console.log(`Notificación ${notificacionId} enviada exitosamente`);
      } else {
        await this.marcarComoFallida(notificacionId, resultado.error);
        console.error(`Error enviando notificación ${notificacionId}:`, resultado.error);
      }
    } catch (error) {
      console.error(`Error enviando notificación ${notificacionId}:`, error);
      await this.marcarComoFallida(notificacionId, error.message);
    }
  }

  async obtenerDatosDestinatario(destinatarioId, tipo) {
    try {
      let serviceUrl;
      let endpoint;

      if (tipo === 'paciente') {
        serviceUrl = process.env.PACIENTES_SERVICE || 'http://localhost:3003';
        endpoint = `/api/pacientes/${destinatarioId}`;
      } else if (tipo === 'medico') {
        serviceUrl = process.env.MEDICOS_SERVICE || 'http://localhost:3002';
        endpoint = `/api/medicos/${destinatarioId}`;
      } else {
        throw new Error(`Tipo de destinatario no válido: ${tipo}`);
      }

      const response = await axios.get(`${serviceUrl}${endpoint}`, {
        timeout: 5000
      });

      return response.data.data;
    } catch (error) {
      console.error('Error obteniendo datos del destinatario:', error);
      return null;
    }
  }

  async enviarEmail(notificacion, destinatario) {
    // Simulación de envío de email
    // En producción, aquí se integraría con un servicio real como SendGrid, SES, etc.
    try {
      if (!destinatario.email) {
        return { exitoso: false, error: 'Destinatario sin email' };
      }

      console.log(`Simulando envío de email a: ${destinatario.email}`);
      console.log(`Asunto: ${notificacion.titulo}`);
      console.log(`Mensaje: ${notificacion.mensaje}`);
      
      // Simular delay de envío
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return { exitoso: true };
    } catch (error) {
      return { exitoso: false, error: error.message };
    }
  }

  async enviarSMS(notificacion, destinatario) {
    // Simulación de envío de SMS
    // En producción, aquí se integraría con Twilio, AWS SNS, etc.
    try {
      if (!destinatario.telefono) {
        return { exitoso: false, error: 'Destinatario sin teléfono' };
      }

      console.log(`Simulando envío de SMS a: ${destinatario.telefono}`);
      console.log(`Mensaje: ${notificacion.mensaje}`);
      
      // Simular delay de envío
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return { exitoso: true };
    } catch (error) {
      return { exitoso: false, error: error.message };
    }
  }

  async enviarNotificacionSistema(notificacion, destinatario) {
    // Las notificaciones del sistema se consideran enviadas automáticamente
    // Se pueden mostrar en el dashboard o interfaz del usuario
    try {
      console.log(`Notificación del sistema para: ${destinatario.nombre} ${destinatario.apellido}`);
      console.log(`Título: ${notificacion.titulo}`);
      console.log(`Mensaje: ${notificacion.mensaje}`);
      
      return { exitoso: true };
    } catch (error) {
      return { exitoso: false, error: error.message };
    }
  }

  async marcarComoEnviada(notificacionId) {
    const query = `
      UPDATE notificaciones 
      SET estado = 'enviada', fecha_envio = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    await database.getPool().execute(query, [notificacionId]);
  }

  async marcarComoFallida(notificacionId, error) {
    const query = `
      UPDATE notificaciones 
      SET estado = 'fallida', 
          metadata = JSON_SET(COALESCE(metadata, '{}'), '$.error', ?)
      WHERE id = ?
    `;
    await database.getPool().execute(query, [error, notificacionId]);
  }

  async marcarComoLeida(notificacionId) {
    const query = `
      UPDATE notificaciones 
      SET estado = 'leida', fecha_lectura = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    await database.getPool().execute(query, [notificacionId]);
  }

  async obtenerNotificaciones(filtros = {}) {
    let query = 'SELECT * FROM notificaciones WHERE 1=1';
    const params = [];

    if (filtros.destinatario_id) {
      query += ' AND destinatario_id = ?';
      params.push(filtros.destinatario_id);
    }

    if (filtros.tipo_destinatario) {
      query += ' AND tipo_destinatario = ?';
      params.push(filtros.tipo_destinatario);
    }

    if (filtros.estado) {
      query += ' AND estado = ?';
      params.push(filtros.estado);
    }

    if (filtros.tipo_notificacion) {
      query += ' AND tipo_notificacion = ?';
      params.push(filtros.tipo_notificacion);
    }

    query += ' ORDER BY created_at DESC';

    if (filtros.limite) {
      query += ' LIMIT ?';
      params.push(parseInt(filtros.limite));
    }

    const [rows] = await database.getPool().execute(query, params);
    return rows;
  }

  async obtenerNotificacionPorId(id) {
    const query = 'SELECT * FROM notificaciones WHERE id = ?';
    const [rows] = await database.getPool().execute(query, [id]);
    return rows[0] || null;
  }

  async reenviarNotificacion(notificacionId) {
    // Marcar como pendiente y reenviar
    const query = 'UPDATE notificaciones SET estado = "pendiente" WHERE id = ?';
    await database.getPool().execute(query, [notificacionId]);
    
    await this.enviarNotificacion(notificacionId);
  }
}

module.exports = NotificacionService;
