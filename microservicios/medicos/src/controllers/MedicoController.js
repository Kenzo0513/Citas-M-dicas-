const database = require('../database');
const { v4: uuidv4 } = require('uuid');

class MedicoController {
  // POST /api/medicos - Crear nuevo médico
  async crearMedico(req, res) {
    try {
      const { nombre, apellido, especialidad, telefono, email, numero_licencia } = req.body;

      // Validaciones básicas
      if (!nombre || !apellido || !especialidad || !numero_licencia) {
        return res.status(400).json({
          success: false,
          message: 'Nombre, apellido, especialidad y número de licencia son requeridos'
        });
      }

      const medicoId = uuidv4();
      const query = `
        INSERT INTO medicos (id, nombre, apellido, especialidad, telefono, email, numero_licencia)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      await database.getPool().execute(query, [
        medicoId, nombre, apellido, especialidad, telefono, email, numero_licencia
      ]);

      // Crear horarios básicos (Lunes a Viernes, 8:00 AM - 5:00 PM)
      await this.crearHorariosBasicos(medicoId);

      // Obtener el médico creado
      const medico = await this.obtenerMedicoPorId(medicoId);

      res.status(201).json({
        success: true,
        message: 'Médico creado exitosamente',
        data: medico
      });
    } catch (error) {
      console.error('Error creando médico:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({
          success: false,
          message: 'El email o número de licencia ya existe'
        });
      }
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/medicos - Obtener todos los médicos
  async obtenerMedicos(req, res) {
    try {
      const { especialidad, activo } = req.query;
      
      let query = 'SELECT * FROM medicos WHERE 1=1';
      const params = [];

      if (especialidad) {
        query += ' AND especialidad = ?';
        params.push(especialidad);
      }

      if (activo !== undefined) {
        query += ' AND activo = ?';
        params.push(activo === 'true');
      }

      query += ' ORDER BY apellido, nombre';

      const [rows] = await database.getPool().execute(query, params);

      res.json({
        success: true,
        data: rows,
        count: rows.length
      });
    } catch (error) {
      console.error('Error obteniendo médicos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/medicos/:id - Obtener médico por ID
  async obtenerMedicoPorId(req, res) {
    try {
      const medicoId = typeof req === 'string' ? req : req.params.id;
      
      const query = 'SELECT * FROM medicos WHERE id = ?';
      const [rows] = await database.getPool().execute(query, [medicoId]);

      if (rows.length === 0) {
        if (typeof req === 'string') {
          return null; // Método interno
        }
        return res.status(404).json({
          success: false,
          message: 'Médico no encontrado'
        });
      }

      const medico = rows[0];

      if (typeof req === 'string') {
        return medico; // Método interno
      }

      res.json({
        success: true,
        data: medico
      });
    } catch (error) {
      console.error('Error obteniendo médico:', error);
      if (typeof req === 'string') {
        throw error; // Método interno
      }
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // PUT /api/medicos/:id - Actualizar médico
  async actualizarMedico(req, res) {
    try {
      const medicoId = req.params.id;
      const { nombre, apellido, especialidad, telefono, email, activo } = req.body;

      // Verificar que el médico existe
      const medicoExistente = await this.obtenerMedicoPorId(medicoId);
      if (!medicoExistente) {
        return res.status(404).json({
          success: false,
          message: 'Médico no encontrado'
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
      if (especialidad !== undefined) {
        campos.push('especialidad = ?');
        valores.push(especialidad);
      }
      if (telefono !== undefined) {
        campos.push('telefono = ?');
        valores.push(telefono);
      }
      if (email !== undefined) {
        campos.push('email = ?');
        valores.push(email);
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

      valores.push(medicoId);
      const query = `UPDATE medicos SET ${campos.join(', ')} WHERE id = ?`;

      await database.getPool().execute(query, valores);

      // Obtener médico actualizado
      const medicoActualizado = await this.obtenerMedicoPorId(medicoId);

      res.json({
        success: true,
        message: 'Médico actualizado exitosamente',
        data: medicoActualizado
      });
    } catch (error) {
      console.error('Error actualizando médico:', error);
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

  // DELETE /api/medicos/:id - Desactivar médico
  async desactivarMedico(req, res) {
    try {
      const medicoId = req.params.id;

      const query = 'UPDATE medicos SET activo = false WHERE id = ?';
      const [result] = await database.getPool().execute(query, [medicoId]);

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: 'Médico no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Médico desactivado exitosamente'
      });
    } catch (error) {
      console.error('Error desactivando médico:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/medicos/:id/disponibilidad - Verificar disponibilidad del médico
  async verificarDisponibilidad(req, res) {
    try {
      const medicoId = req.params.id;
      const { fecha_hora } = req.query;

      if (!fecha_hora) {
        return res.status(400).json({
          success: false,
          message: 'Fecha y hora son requeridas'
        });
      }

      // Verificar que el médico existe y está activo
      const medico = await this.obtenerMedicoPorId(medicoId);
      if (!medico) {
        return res.status(404).json({
          success: false,
          message: 'Médico no encontrado'
        });
      }

      if (!medico.activo) {
        return res.json({
          success: true,
          disponible: false,
          motivo: 'Médico no activo'
        });
      }

      const fecha = new Date(fecha_hora);
      const diaSemana = fecha.getDay() === 0 ? 7 : fecha.getDay(); // Domingo = 7
      const hora = fecha.toTimeString().slice(0, 5); // HH:MM

      // Verificar horarios del médico
      const query = `
        SELECT * FROM horarios_medicos 
        WHERE medico_id = ? 
        AND dia_semana = ? 
        AND hora_inicio <= ? 
        AND hora_fin >= ? 
        AND activo = true
      `;

      const [horarios] = await database.getPool().execute(query, [
        medicoId, diaSemana, hora, hora
      ]);

      const disponible = horarios.length > 0;

      res.json({
        success: true,
        disponible,
        motivo: disponible ? null : 'Fuera del horario de atención'
      });
    } catch (error) {
      console.error('Error verificando disponibilidad:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // GET /api/medicos/:id/horarios - Obtener horarios del médico
  async obtenerHorarios(req, res) {
    try {
      const medicoId = req.params.id;

      const query = `
        SELECT * FROM horarios_medicos 
        WHERE medico_id = ? 
        ORDER BY dia_semana, hora_inicio
      `;

      const [rows] = await database.getPool().execute(query, [medicoId]);

      res.json({
        success: true,
        data: rows
      });
    } catch (error) {
      console.error('Error obteniendo horarios:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // POST /api/medicos/:id/horarios - Crear horario para médico
  async crearHorario(req, res) {
    try {
      const medicoId = req.params.id;
      const { dia_semana, hora_inicio, hora_fin } = req.body;

      if (!dia_semana || !hora_inicio || !hora_fin) {
        return res.status(400).json({
          success: false,
          message: 'Día de semana, hora inicio y hora fin son requeridos'
        });
      }

      if (dia_semana < 1 || dia_semana > 7) {
        return res.status(400).json({
          success: false,
          message: 'Día de semana debe ser entre 1 (Lunes) y 7 (Domingo)'
        });
      }

      const horarioId = uuidv4();
      const query = `
        INSERT INTO horarios_medicos (id, medico_id, dia_semana, hora_inicio, hora_fin)
        VALUES (?, ?, ?, ?, ?)
      `;

      await database.getPool().execute(query, [
        horarioId, medicoId, dia_semana, hora_inicio, hora_fin
      ]);

      res.status(201).json({
        success: true,
        message: 'Horario creado exitosamente',
        data: { id: horarioId, medico_id: medicoId, dia_semana, hora_inicio, hora_fin }
      });
    } catch (error) {
      console.error('Error creando horario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Método privado para crear horarios básicos
  async crearHorariosBasicos(medicoId) {
    try {
      const horariosBasicos = [
        { dia: 2, hora_inicio: '08:00', hora_fin: '17:00' }, // Lunes
        { dia: 3, hora_inicio: '08:00', hora_fin: '17:00' }, // Martes
        { dia: 4, hora_inicio: '08:00', hora_fin: '17:00' }, // Miércoles
        { dia: 5, hora_inicio: '08:00', hora_fin: '17:00' }, // Jueves
        { dia: 6, hora_inicio: '08:00', hora_fin: '17:00' }  // Viernes
      ];

      for (const horario of horariosBasicos) {
        const horarioId = uuidv4();
        const query = `
          INSERT INTO horarios_medicos (id, medico_id, dia_semana, hora_inicio, hora_fin, activo)
          VALUES (?, ?, ?, ?, ?, true)
        `;
        
        await database.getPool().execute(query, [
          horarioId, medicoId, horario.dia, horario.hora_inicio, horario.hora_fin
        ]);
      }
    } catch (error) {
      console.error('Error creando horarios básicos:', error);
      // No lanzamos el error para no fallar la creación del médico
    }
  }

  // GET /health - Health check
  async healthCheck(req, res) {
    res.json({
      status: 'OK',
      service: 'Médicos',
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = MedicoController;
