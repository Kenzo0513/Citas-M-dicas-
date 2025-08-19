const database = require('../database');
const { v4: uuidv4 } = require('uuid');

class PacienteController {
  // POST /api/pacientes - Crear nuevo paciente
  async crearPaciente(req, res) {
    try {
      const { 
        nombre, apellido, fecha_nacimiento, genero, telefono, email, 
        direccion, numero_identidad, tipo_identidad 
      } = req.body;

      // Validaciones básicas
      if (!nombre || !apellido || !fecha_nacimiento || !genero || !numero_identidad) {
        return res.status(400).json({
          success: false,
          message: 'Nombre, apellido, fecha de nacimiento, género y número de identidad son requeridos'
        });
      }

      const pacienteId = uuidv4();
      const query = `
        INSERT INTO pacientes (id, nombre, apellido, fecha_nacimiento, genero, telefono, email, direccion, numero_identidad, tipo_identidad)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await database.getPool().execute(query, [
        pacienteId, nombre, apellido, fecha_nacimiento, genero, telefono, 
        email, direccion, numero_identidad, tipo_identidad || 'cedula'
      ]);

      res.status(201).json({
        success: true,
        message: 'Paciente creado exitosamente',
        data: {
          id: pacienteId,
          nombre,
          apellido,
          fecha_nacimiento,
          genero,
          telefono,
          email,
          direccion,
          numero_identidad,
          tipo_identidad: tipo_identidad || 'cedula'
        }
      });
    } catch (error) {
      console.error('Error creando paciente:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({
          success: false,
          message: 'El email o número de identidad ya existe'
        });
      }
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/pacientes - Obtener todos los pacientes
  async obtenerPacientes(req, res) {
    try {
      const { activo, buscar } = req.query;
      
      let query = 'SELECT * FROM pacientes WHERE 1=1';
      const params = [];

      if (activo !== undefined) {
        query += ' AND activo = ?';
        params.push(activo === 'true');
      }

      if (buscar) {
        query += ' AND (nombre LIKE ? OR apellido LIKE ? OR numero_identidad LIKE ?)';
        const buscarParam = `%${buscar}%`;
        params.push(buscarParam, buscarParam, buscarParam);
      }

      query += ' ORDER BY apellido, nombre';

      const [rows] = await database.getPool().execute(query, params);

      res.json({
        success: true,
        data: rows,
        count: rows.length
      });
    } catch (error) {
      console.error('Error obteniendo pacientes:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/pacientes/:id - Obtener paciente por ID
  async obtenerPacientePorId(req, res) {
    try {
      const pacienteId = typeof req === 'string' ? req : req.params.id;
      
      const query = 'SELECT * FROM pacientes WHERE id = ?';
      const [rows] = await database.getPool().execute(query, [pacienteId]);

      if (rows.length === 0) {
        if (typeof req === 'string') {
          return null; // Método interno
        }
        return res.status(404).json({
          success: false,
          message: 'Paciente no encontrado'
        });
      }

      const paciente = rows[0];

      if (typeof req === 'string') {
        return paciente; // Método interno
      }

      res.json({
        success: true,
        data: paciente
      });
    } catch (error) {
      console.error('Error obteniendo paciente:', error);
      if (typeof req === 'string') {
        throw error; // Método interno
      }
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // PUT /api/pacientes/:id - Actualizar paciente
  async actualizarPaciente(req, res) {
    try {
      const pacienteId = req.params.id;
      const { 
        nombre, apellido, fecha_nacimiento, genero, telefono, email, 
        direccion, tipo_identidad, activo 
      } = req.body;

      // Verificar que el paciente existe
      const pacienteExistente = await this.obtenerPacientePorId(pacienteId);
      if (!pacienteExistente) {
        return res.status(404).json({
          success: false,
          message: 'Paciente no encontrado'
        });
      }

      const campos = [];
      const valores = [];

      if (nombre !== undefined) {
        campos.push('nombre = ?');
        valores.push(nombre);
      }
      if (apellido !== undefined) {
        campos.push('apellido = ?');
        valores.push(apellido);
      }
      if (fecha_nacimiento !== undefined) {
        campos.push('fecha_nacimiento = ?');
        valores.push(fecha_nacimiento);
      }
      if (genero !== undefined) {
        campos.push('genero = ?');
        valores.push(genero);
      }
      if (telefono !== undefined) {
        campos.push('telefono = ?');
        valores.push(telefono);
      }
      if (email !== undefined) {
        campos.push('email = ?');
        valores.push(email);
      }
      if (direccion !== undefined) {
        campos.push('direccion = ?');
        valores.push(direccion);
      }
      if (tipo_identidad !== undefined) {
        campos.push('tipo_identidad = ?');
        valores.push(tipo_identidad);
      }
      if (activo !== undefined) {
        campos.push('activo = ?');
        valores.push(activo);
      }

      if (campos.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No hay campos para actualizar'
        });
      }

      valores.push(pacienteId);
      const query = `UPDATE pacientes SET ${campos.join(', ')} WHERE id = ?`;

      await database.getPool().execute(query, valores);

      // Obtener paciente actualizado
      const pacienteActualizado = await this.obtenerPacientePorId(pacienteId);

      res.json({
        success: true,
        message: 'Paciente actualizado exitosamente',
        data: pacienteActualizado
      });
    } catch (error) {
      console.error('Error actualizando paciente:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({
          success: false,
          message: 'El email ya existe'
        });
      }
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // DELETE /api/pacientes/:id - Desactivar paciente
  async desactivarPaciente(req, res) {
    try {
      const pacienteId = req.params.id;

      const query = 'UPDATE pacientes SET activo = false WHERE id = ?';
      const [result] = await database.getPool().execute(query, [pacienteId]);

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: 'Paciente no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Paciente desactivado exitosamente'
      });
    } catch (error) {
      console.error('Error desactivando paciente:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/pacientes/:id/historial - Obtener historial médico
  async obtenerHistorialMedico(req, res) {
    try {
      const pacienteId = req.params.id;

      const query = 'SELECT * FROM historial_medico WHERE paciente_id = ?';
      const [rows] = await database.getPool().execute(query, [pacienteId]);

      res.json({
        success: true,
        data: rows[0] || null
      });
    } catch (error) {
      console.error('Error obteniendo historial médico:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // POST /api/pacientes/:id/historial - Crear/actualizar historial médico
  async actualizarHistorialMedico(req, res) {
    try {
      const pacienteId = req.params.id;
      const { 
        alergias, enfermedades_cronicas, medicamentos_actuales,
        contacto_emergencia_nombre, contacto_emergencia_telefono, observaciones
      } = req.body;

      // Verificar que el paciente existe
      const paciente = await this.obtenerPacientePorId(pacienteId);
      if (!paciente) {
        return res.status(404).json({
          success: false,
          message: 'Paciente no encontrado'
        });
      }

      // Verificar si ya existe historial
      const queryExiste = 'SELECT id FROM historial_medico WHERE paciente_id = ?';
      const [existe] = await database.getPool().execute(queryExiste, [pacienteId]);

      let query;
      let params;

      if (existe.length > 0) {
        // Actualizar historial existente
        const campos = [];
        const valores = [];

        if (alergias !== undefined) {
          campos.push('alergias = ?');
          valores.push(alergias);
        }
        if (enfermedades_cronicas !== undefined) {
          campos.push('enfermedades_cronicas = ?');
          valores.push(enfermedades_cronicas);
        }
        if (medicamentos_actuales !== undefined) {
          campos.push('medicamentos_actuales = ?');
          valores.push(medicamentos_actuales);
        }
        if (contacto_emergencia_nombre !== undefined) {
          campos.push('contacto_emergencia_nombre = ?');
          valores.push(contacto_emergencia_nombre);
        }
        if (contacto_emergencia_telefono !== undefined) {
          campos.push('contacto_emergencia_telefono = ?');
          valores.push(contacto_emergencia_telefono);
        }
        if (observaciones !== undefined) {
          campos.push('observaciones = ?');
          valores.push(observaciones);
        }

        if (campos.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'No hay campos para actualizar'
          });
        }

        valores.push(pacienteId);
        query = `UPDATE historial_medico SET ${campos.join(', ')} WHERE paciente_id = ?`;
        params = valores;
      } else {
        // Crear nuevo historial
        const historialId = uuidv4();
        query = `
          INSERT INTO historial_medico (id, paciente_id, alergias, enfermedades_cronicas, 
                                      medicamentos_actuales, contacto_emergencia_nombre, 
                                      contacto_emergencia_telefono, observaciones)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        params = [
          historialId, pacienteId, alergias, enfermedades_cronicas,
          medicamentos_actuales, contacto_emergencia_nombre,
          contacto_emergencia_telefono, observaciones
        ];
      }

      await database.getPool().execute(query, params);

      // Obtener historial actualizado
      const queryHistorial = 'SELECT * FROM historial_medico WHERE paciente_id = ?';
      const [historial] = await database.getPool().execute(queryHistorial, [pacienteId]);

      res.json({
        success: true,
        message: 'Historial médico actualizado exitosamente',
        data: historial[0]
      });
    } catch (error) {
      console.error('Error actualizando historial médico:', error);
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
      service: 'Pacientes',
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = PacienteController;
