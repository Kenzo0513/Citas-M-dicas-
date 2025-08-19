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
        database: process.env.DB_NAME || 'citas_medicas',
        connectionLimit: 10,
        acquireTimeout: 60000,
        timeout: 60000
      });

      // Probar la conexión
      const connection = await this.pool.getConnection();
      console.log('Conectado a la base de datos MySQL');
      connection.release();

      // Crear tablas si no existen
      await this.createTables();
    } catch (error) {
      console.error('Error conectando a la base de datos:', error);
      throw error;
    }
  }

  async createTables() {
    const createCitasTable = `
      CREATE TABLE IF NOT EXISTS citas (
        id VARCHAR(36) PRIMARY KEY,
        paciente_id VARCHAR(36) NOT NULL,
        medico_id VARCHAR(36) NOT NULL,
        fecha_hora DATETIME NOT NULL,
        estado ENUM('agendada', 'cancelada', 'completada') DEFAULT 'agendada',
        tipo_turno ENUM('normal', 'extra') DEFAULT 'normal',
        motivo TEXT,
        observaciones TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_paciente (paciente_id),
        INDEX idx_medico (medico_id),
        INDEX idx_fecha (fecha_hora),
        INDEX idx_estado (estado),
        INDEX idx_tipo_turno (tipo_turno)
      )
    `;

    try {
      await this.pool.execute(createCitasTable);
      console.log('Tabla citas creada o ya existe');
    } catch (error) {
      console.error('Error creando tabla citas:', error);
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
