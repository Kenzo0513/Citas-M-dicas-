const amqp = require('amqplib');

class EventBus {
  constructor() {
    this.connection = null;
    this.channel = null;
  }

  async connect() {
    try {
      const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost';
      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();
      
      // Crear exchange para eventos
      await this.channel.assertExchange('citas_events', 'direct', { durable: true });
      
      console.log('Conectado a RabbitMQ');
    } catch (error) {
      console.error('Error conectando a RabbitMQ:', error);
      // En desarrollo, continuar sin RabbitMQ
      if (process.env.NODE_ENV !== 'production') {
        console.warn('Continuando sin RabbitMQ en modo desarrollo');
        return;
      }
      throw error;
    }
  }

  async publicarEvento(tipoEvento, datos) {
    if (!this.channel) {
      console.warn('Canal RabbitMQ no disponible, saltando evento:', tipoEvento);
      return;
    }

    try {
      const evento = {
        tipo: tipoEvento,
        datos: datos,
        timestamp: new Date().toISOString(),
        id: require('uuid').v4()
      };

      await this.channel.publish(
        'citas_events',
        tipoEvento,
        Buffer.from(JSON.stringify(evento)),
        { persistent: true }
      );

      console.log(`Evento publicado: ${tipoEvento}`, evento.id);
    } catch (error) {
      console.error('Error publicando evento:', error);
    }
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

module.exports = new EventBus();
