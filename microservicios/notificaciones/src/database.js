const mysql = require('mysql2/promise');

class Database {
  constructor() {
    this.pool = null;
  }

  async connect() {
    try {
      this.pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'notificaciones',
        connectionLimit: 10,
        acquireTimeout: 60000,
        timeout: 60000
      });

      const connection = await this.pool.getConnection();
      console.log('Conectado a la base de datos MySQL (Notificaciones)');
      connection.release();

      await this.createTables();
    } catch (error) {
      console.error('Error conectando a la base de datos:', error);
      throw error;
    }
  }

  async createTables() {
    const createNotificacionesTable = `
      CREATE TABLE IF NOT EXISTS notificaciones (
        id VARCHAR(36) PRIMARY KEY,
        destinatario_id VARCHAR(36) NOT NULL,
        tipo_destinatario ENUM('paciente', 'medico') NOT NULL,
        tipo_notificacion ENUM('cita_confirmada', 'cita_modificada', 'cita_cancelada', 'recordatorio', 'otro') NOT NULL,
        titulo VARCHAR(255) NOT NULL,
        mensaje TEXT NOT NULL,
        canal ENUM('email', 'sms', 'push', 'sistema') NOT NULL,
        estado ENUM('pendiente', 'enviada', 'fallida', 'leida') DEFAULT 'pendiente',
        cita_id VARCHAR(36),
        fecha_envio TIMESTAMP NULL,
        fecha_lectura TIMESTAMP NULL,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_destinatario (destinatario_id),
        INDEX idx_tipo_destinatario (tipo_destinatario),
        INDEX idx_tipo_notificacion (tipo_notificacion),
        INDEX idx_estado (estado),
        INDEX idx_cita (cita_id),
        INDEX idx_fecha_envio (fecha_envio)
      )
    `;

    try {
      await this.pool.execute(createNotificacionesTable);
      console.log('Tablas de notificaciones creadas o ya existen');
    } catch (error) {
      console.error('Error creando tablas:', error);
      throw error;
    }
  }

  getPool() {
    return this.pool;
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
    }
  }
}

module.exports = new Database();
