const database = require('../database');

class CitaRepository {
  async crear(cita) {
    const query = `
      INSERT INTO citas (id, paciente_id, medico_id, fecha_hora, estado, motivo, observaciones)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const [result] = await database.getPool().execute(query, [
      cita.id,
      cita.paciente_id,
      cita.medico_id,
      cita.fecha_hora,
      cita.estado || 'agendada',
      cita.motivo,
      cita.observaciones
    ]);

    return result.affectedRows > 0;
  }

  async obtenerPorId(id) {
    const query = 'SELECT * FROM citas WHERE id = ?';
    const [rows] = await database.getPool().execute(query, [id]);
    return rows[0] || null;
  }

  async obtenerPorPaciente(pacienteId) {
    const query = 'SELECT * FROM citas WHERE paciente_id = ? ORDER BY fecha_hora DESC';
    const [rows] = await database.getPool().execute(query, [pacienteId]);
    return rows;
  }

  async obtenerPorMedico(medicoId) {
    const query = 'SELECT * FROM citas WHERE medico_id = ? ORDER BY fecha_hora ASC';
    const [rows] = await database.getPool().execute(query, [medicoId]);
    return rows;
  }

  async verificarDisponibilidad(medicoId, fechaHora) {
    const query = `
      SELECT COUNT(*) as count 
      FROM citas 
      WHERE medico_id = ? 
      AND fecha_hora = ? 
      AND estado != 'cancelada'
    `;
    
    const [rows] = await database.getPool().execute(query, [medicoId, fechaHora]);
    return rows[0].count === 0;
  }

  async actualizar(id, datos) {
    const campos = [];
    const valores = [];

    Object.keys(datos).forEach(key => {
      if (datos[key] !== undefined) {
        campos.push(`${key} = ?`);
        valores.push(datos[key]);
      }
    });

    if (campos.length === 0) {
      return false;
    }

    valores.push(id);
    const query = `UPDATE citas SET ${campos.join(', ')} WHERE id = ?`;
    
    const [result] = await database.getPool().execute(query, valores);
    return result.affectedRows > 0;
  }

  async cancelar(id) {
    const query = 'UPDATE citas SET estado = "cancelada" WHERE id = ?';
    const [result] = await database.getPool().execute(query, [id]);
    return result.affectedRows > 0;
  }

  async obtenerTodas(filtros = {}) {
    let query = 'SELECT * FROM citas WHERE 1=1';
    const valores = [];

    if (filtros.estado) {
      query += ' AND estado = ?';
      valores.push(filtros.estado);
    }

    if (filtros.fecha_desde) {
      query += ' AND fecha_hora >= ?';
      valores.push(filtros.fecha_desde);
    }

    if (filtros.fecha_hasta) {
      query += ' AND fecha_hora <= ?';
      valores.push(filtros.fecha_hasta);
    }

    query += ' ORDER BY fecha_hora ASC';

    const [rows] = await database.getPool().execute(query, valores);
    return rows;
  }
}

module.exports = CitaRepository;
