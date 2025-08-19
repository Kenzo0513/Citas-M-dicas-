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
        database: process.env.DB_NAME || 'pacientes',
        connectionLimit: 10,
        acquireTimeout: 60000,
        timeout: 60000
      });

      const connection = await this.pool.getConnection();
      console.log('Conectado a la base de datos MySQL (Pacientes)');
      connection.release();

      await this.createTables();
    } catch (error) {
      console.error('Error conectando a la base de datos:', error);
      throw error;
    }
  }

  async createTables() {
    const createPacientesTable = `
      CREATE TABLE IF NOT EXISTS pacientes (
        id VARCHAR(36) PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        apellido VARCHAR(100) NOT NULL,
        fecha_nacimiento DATE NOT NULL,
        genero ENUM('M', 'F', 'Otro') NOT NULL,
        telefono VARCHAR(20),
        email VARCHAR(100) UNIQUE,
        direccion TEXT,
        numero_identidad VARCHAR(20) UNIQUE NOT NULL,
        tipo_identidad ENUM('cedula', 'pasaporte', 'otro') DEFAULT 'cedula',
        activo BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_identidad (numero_identidad),
        INDEX idx_activo (activo),
        INDEX idx_nombre (nombre, apellido)
      )
    `;

    const createHistorialTable = `
      CREATE TABLE IF NOT EXISTS historial_medico (
        id VARCHAR(36) PRIMARY KEY,
        paciente_id VARCHAR(36) NOT NULL,
        alergias TEXT,
        enfermedades_cronicas TEXT,
        medicamentos_actuales TEXT,
        contacto_emergencia_nombre VARCHAR(100),
        contacto_emergencia_telefono VARCHAR(20),
        observaciones TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
        INDEX idx_paciente (paciente_id)
      )
    `;

    try {
      await this.pool.execute(createPacientesTable);
      await this.pool.execute(createHistorialTable);
      console.log('Tablas de pacientes creadas o ya existen');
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
