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
        database: process.env.DB_NAME || 'medicos',
        connectionLimit: 10,
        acquireTimeout: 60000,
        timeout: 60000
      });

      const connection = await this.pool.getConnection();
      console.log('Conectado a la base de datos MySQL (Médicos)');
      connection.release();

      await this.createTables();
    } catch (error) {
      console.error('Error conectando a la base de datos:', error);
      throw error;
    }
  }

  async createTables() {
    const createMedicosTable = `
      CREATE TABLE IF NOT EXISTS medicos (
        id VARCHAR(36) PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        apellido VARCHAR(100) NOT NULL,
        especialidad VARCHAR(100) NOT NULL,
        telefono VARCHAR(20),
        email VARCHAR(100) UNIQUE,
        numero_licencia VARCHAR(50) UNIQUE NOT NULL,
        activo BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_especialidad (especialidad),
        INDEX idx_email (email),
        INDEX idx_licencia (numero_licencia),
        INDEX idx_activo (activo)
      )
    `;

    const createHorariosTable = `
      CREATE TABLE IF NOT EXISTS horarios_medicos (
        id VARCHAR(36) PRIMARY KEY,
        medico_id VARCHAR(36) NOT NULL,
        dia_semana TINYINT NOT NULL COMMENT '1=Lunes, 7=Domingo',
        hora_inicio TIME NOT NULL,
        hora_fin TIME NOT NULL,
        activo BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE CASCADE,
        INDEX idx_medico (medico_id),
        INDEX idx_dia (dia_semana)
      )
    `;

    try {
      await this.pool.execute(createMedicosTable);
      await this.pool.execute(createHorariosTable);
      console.log('Tablas de médicos creadas o ya existen');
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
