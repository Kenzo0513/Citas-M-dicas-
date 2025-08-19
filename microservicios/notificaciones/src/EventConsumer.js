const amqp = require('amqplib');
const NotificacionService = require('./services/NotificacionService');

class EventConsumer {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.notificacionService = new NotificacionService();
  }

  async connect() {
    try {
      const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost';
      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();
      
      // Crear exchange y colas
      await this.channel.assertExchange('citas_events', 'direct', { durable: true });
      
      // Cola para eventos de citas
      const queue = await this.channel.assertQueue('notificaciones_citas', { 
        durable: true 
      });

      // Vincular eventos de citas
      await this.channel.bindQueue(queue.queue, 'citas_events', 'CitaConfirmada');
      await this.channel.bindQueue(queue.queue, 'citas_events', 'CitaModificada');
      await this.channel.bindQueue(queue.queue, 'citas_events', 'CitaCancelada');

      // Consumir mensajes
      await this.channel.consume(queue.queue, async (mensaje) => {
        if (mensaje) {
          try {
            const evento = JSON.parse(mensaje.content.toString());
            await this.procesarEvento(evento);
            this.channel.ack(mensaje);
          } catch (error) {
            console.error('Error procesando evento:', error);
            this.channel.nack(mensaje, false, false); // Rechazar sin reintento
          }
        }
      });

      console.log('Consumidor de eventos conectado a RabbitMQ');
    } catch (error) {
      console.error('Error conectando consumidor de eventos:', error);
      // En desarrollo, continuar sin RabbitMQ
      if (process.env.NODE_ENV !== 'production') {
        console.warn('Continuando sin RabbitMQ en modo desarrollo');
        return;
      }
      throw error;
    }
  }

  async procesarEvento(evento) {
    console.log('Procesando evento:', evento.tipo, evento.id);

    try {
      switch (evento.tipo) {
        case 'CitaConfirmada':
          await this.procesarCitaConfirmada(evento.datos);
          break;
        case 'CitaModificada':
          await this.procesarCitaModificada(evento.datos);
          break;
        case 'CitaCancelada':
          await this.procesarCitaCancelada(evento.datos);
          break;
        default:
          console.warn('Tipo de evento no reconocido:', evento.tipo);
      }
    } catch (error) {
      console.error(`Error procesando evento ${evento.tipo}:`, error);
      throw error;
    }
  }

  async procesarCitaConfirmada(datos) {
    const { citaId, pacienteId, medicoId, fechaHora, motivo } = datos;
    
    const fechaCita = new Date(fechaHora);
    const fechaFormateada = fechaCita.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Notificación al paciente
    await this.notificacionService.crearNotificacion({
      destinatario_id: pacienteId,
      tipo_destinatario: 'paciente',
      tipo_notificacion: 'cita_confirmada',
      titulo: 'Cita Médica Confirmada',
      mensaje: `Su cita médica ha sido confirmada para el ${fechaFormateada}. Motivo: ${motivo || 'Consulta general'}`,
      canal: 'email',
      cita_id: citaId
    });

    // Notificación al médico
    await this.notificacionService.crearNotificacion({
      destinatario_id: medicoId,
      tipo_destinatario: 'medico',
      tipo_notificacion: 'cita_confirmada',
      titulo: 'Nueva Cita Agendada',
      mensaje: `Se ha agendado una nueva cita para el ${fechaFormateada}. Motivo: ${motivo || 'Consulta general'}`,
      canal: 'sistema',
      cita_id: citaId
    });
  }

  async procesarCitaModificada(datos) {
    const { citaId, pacienteId, medicoId, fechaHora, cambios } = datos;
    
    const fechaCita = new Date(fechaHora);
    const fechaFormateada = fechaCita.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Notificación al paciente
    await this.notificacionService.crearNotificacion({
      destinatario_id: pacienteId,
      tipo_destinatario: 'paciente',
      tipo_notificacion: 'cita_modificada',
      titulo: 'Cita Médica Modificada',
      mensaje: `Su cita médica ha sido modificada. Nueva fecha: ${fechaFormateada}`,
      canal: 'email',
      cita_id: citaId,
      metadata: cambios
    });

    // Notificación al médico
    await this.notificacionService.crearNotificacion({
      destinatario_id: medicoId,
      tipo_destinatario: 'medico',
      tipo_notificacion: 'cita_modificada',
      titulo: 'Cita Modificada',
      mensaje: `Una cita ha sido modificada. Nueva fecha: ${fechaFormateada}`,
      canal: 'sistema',
      cita_id: citaId,
      metadata: cambios
    });
  }

  async procesarCitaCancelada(datos) {
    const { citaId, pacienteId, medicoId, fechaHora } = datos;
    
    const fechaCita = new Date(fechaHora);
    const fechaFormateada = fechaCita.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Notificación al paciente
    await this.notificacionService.crearNotificacion({
      destinatario_id: pacienteId,
      tipo_destinatario: 'paciente',
      tipo_notificacion: 'cita_cancelada',
      titulo: 'Cita Médica Cancelada',
      mensaje: `Su cita médica del ${fechaFormateada} ha sido cancelada`,
      canal: 'email',
      cita_id: citaId
    });

    // Notificación al médico
    await this.notificacionService.crearNotificacion({
      destinatario_id: medicoId,
      tipo_destinatario: 'medico',
      tipo_notificacion: 'cita_cancelada',
      titulo: 'Cita Cancelada',
      mensaje: `La cita del ${fechaFormateada} ha sido cancelada`,
      canal: 'sistema',
      cita_id: citaId
    });
  }

  async close() {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
    } catch (error) {
      console.error('Error cerrando conexión RabbitMQ:', error);
    }
  }
}

module.exports = EventConsumer;
