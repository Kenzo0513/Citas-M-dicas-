const AgendamientoService = require('../services/AgendamientoService');

class CitaController {
  constructor() {
    this.agendamientoService = new AgendamientoService();
  }

  // POST /api/citas - Agendar nueva cita
  async agendarCita(req, res) {
    try {
      const cita = await this.agendamientoService.agendarCita(req.body);
      res.status(201).json({
        success: true,
        message: 'Cita agendada exitosamente',
        data: cita
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // PUT /api/citas/:id - Modificar cita existente
  async modificarCita(req, res) {
    try {
      const citaId = req.params.id;
      const cita = await this.agendamientoService.modificarCita(citaId, req.body);
      res.json({
        success: true,
        message: 'Cita modificada exitosamente',
        data: cita
      });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : 400;
      res.status(status).json({
        success: false,
        message: error.message
      });
    }
  }

  // DELETE /api/citas/:id - Cancelar cita
  async cancelarCita(req, res) {
    try {
      const citaId = req.params.id;
      const cita = await this.agendamientoService.cancelarCita(citaId);
      res.json({
        success: true,
        message: 'Cita cancelada exitosamente',
        data: cita
      });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : 400;
      res.status(status).json({
        success: false,
        message: error.message
      });
    }
  }

  // GET /api/citas - Consultar todas las citas con filtros opcionales
  async consultarCitas(req, res) {
    try {
      const filtros = {
        estado: req.query.estado,
        fecha_desde: req.query.fecha_desde,
        fecha_hasta: req.query.fecha_hasta
      };

      // Remover filtros vacíos
      Object.keys(filtros).forEach(key => {
        if (!filtros[key]) delete filtros[key];
      });

      const citas = await this.agendamientoService.consultarCitas(filtros);
      res.json({
        success: true,
        data: citas,
        count: citas.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // GET /api/citas/:id - Consultar cita específica
  async consultarCitaPorId(req, res) {
    try {
      const citaId = req.params.id;
      const cita = await this.agendamientoService.consultarCitaPorId(citaId);
      res.json({
        success: true,
        data: cita
      });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : 500;
      res.status(status).json({
        success: false,
        message: error.message
      });
    }
  }

  // GET /api/citas/paciente/:pacienteId - Consultar citas por paciente
  async consultarCitasPorPaciente(req, res) {
    try {
      const pacienteId = req.params.pacienteId;
      const citas = await this.agendamientoService.consultarCitasPorPaciente(pacienteId);
      res.json({
        success: true,
        data: citas,
        count: citas.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // GET /api/citas/medico/:medicoId - Consultar citas por médico
  async consultarCitasPorMedico(req, res) {
    try {
      const medicoId = req.params.medicoId;
      const citas = await this.agendamientoService.consultarCitasPorMedico(medicoId);
      res.json({
        success: true,
        data: citas,
        count: citas.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // GET /health - Health check
  async healthCheck(req, res) {
    res.json({
      status: 'OK',
      service: 'Agendamiento',
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = CitaController;
