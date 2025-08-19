const CitaRepository = require('../repositories/CitaRepository');
const eventBus = require('../eventBus');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

class AgendamientoService {
  constructor() {
    this.citaRepository = new CitaRepository();
  }

  async agendarCita(datosCita) {
    try {
      // 1. Validar datos básicos
      this.validarDatosCita(datosCita);

      // 2. Verificar disponibilidad del médico
      const disponible = await this.verificarDisponibilidadMedico(
        datosCita.medico_id, 
        datosCita.fecha_hora
      );

      let tipoTurno = 'normal';
      let fechaHoraFinal = datosCita.fecha_hora;

      if (!disponible) {
        // Intentar crear turno extra si está permitido
        if (datosCita.permitir_turno_extra !== false) {
          const turnoExtra = await this.crearTurnoExtra(datosCita.medico_id, datosCita.fecha_hora);
          if (turnoExtra) {
            tipoTurno = 'extra';
            fechaHoraFinal = turnoExtra.fecha_hora;
            console.log(`Turno extra creado para ${fechaHoraFinal}`);
          } else {
            throw new Error('El médico no está disponible en esa fecha y hora, y no se pudo crear un turno extra');
          }
        } else {
          throw new Error('El médico no está disponible en esa fecha y hora');
        }
      }

      // 3. Crear la cita
      const cita = {
        id: uuidv4(),
        paciente_id: datosCita.paciente_id,
        medico_id: datosCita.medico_id,
        fecha_hora: fechaHoraFinal,
        estado: 'agendada',
        tipo_turno: tipoTurno,
        motivo: datosCita.motivo || '',
        observaciones: datosCita.observaciones || (tipoTurno === 'extra' ? 'Turno extra creado automáticamente' : '')
      };

      const citaCreada = await this.citaRepository.crear(cita);

      if (!citaCreada) {
        throw new Error('Error al crear la cita');
      }

      // 4. Publicar evento de cita confirmada
      await eventBus.publicarEvento('CitaConfirmada', {
        citaId: cita.id,
        pacienteId: cita.paciente_id,
        medicoId: cita.medico_id,
        fechaHora: cita.fecha_hora,
        motivo: cita.motivo
      });

      return cita;
    } catch (error) {
      console.error('Error agendando cita:', error);
      throw error;
    }
  }

  async modificarCita(citaId, nuevosdatos) {
    try {
      // 1. Verificar que la cita existe
      const citaExistente = await this.citaRepository.obtenerPorId(citaId);
      if (!citaExistente) {
        throw new Error('Cita no encontrada');
      }

      if (citaExistente.estado === 'cancelada') {
        throw new Error('No se puede modificar una cita cancelada');
      }

      // 2. Si se cambia fecha/hora o médico, verificar disponibilidad
      if (nuevosdatos.fecha_hora || nuevosdatos.medico_id) {
        const medicoId = nuevosdatos.medico_id || citaExistente.medico_id;
        const fechaHora = nuevosdatos.fecha_hora || citaExistente.fecha_hora;

        const disponible = await this.verificarDisponibilidadMedico(medicoId, fechaHora, citaId);
        if (!disponible) {
          throw new Error('El médico no está disponible en esa fecha y hora');
        }
      }

      // 3. Actualizar la cita
      const actualizada = await this.citaRepository.actualizar(citaId, nuevosdatos);

      if (!actualizada) {
        throw new Error('Error al actualizar la cita');
      }

      // 4. Obtener datos actualizados
      const citaActualizada = await this.citaRepository.obtenerPorId(citaId);

      // 5. Publicar evento de cita modificada
      await eventBus.publicarEvento('CitaModificada', {
        citaId: citaActualizada.id,
        pacienteId: citaActualizada.paciente_id,
        medicoId: citaActualizada.medico_id,
        fechaHora: citaActualizada.fecha_hora,
        cambios: nuevosdatos
      });

      return citaActualizada;
    } catch (error) {
      console.error('Error modificando cita:', error);
      throw error;
    }
  }

  async cancelarCita(citaId) {
    try {
      // 1. Verificar que la cita existe
      const cita = await this.citaRepository.obtenerPorId(citaId);
      if (!cita) {
        throw new Error('Cita no encontrada');
      }

      if (cita.estado === 'cancelada') {
        throw new Error('La cita ya está cancelada');
      }

      // 2. Cancelar la cita
      const cancelada = await this.citaRepository.cancelar(citaId);

      if (!cancelada) {
        throw new Error('Error al cancelar la cita');
      }

      // 3. Publicar evento de cita cancelada
      await eventBus.publicarEvento('CitaCancelada', {
        citaId: cita.id,
        pacienteId: cita.paciente_id,
        medicoId: cita.medico_id,
        fechaHora: cita.fecha_hora
      });

      return { ...cita, estado: 'cancelada' };
    } catch (error) {
      console.error('Error cancelando cita:', error);
      throw error;
    }
  }

  async consultarCitas(filtros = {}) {
    try {
      return await this.citaRepository.obtenerTodas(filtros);
    } catch (error) {
      console.error('Error consultando citas:', error);
      throw error;
    }
  }

  async consultarCitaPorId(citaId) {
    try {
      const cita = await this.citaRepository.obtenerPorId(citaId);
      if (!cita) {
        throw new Error('Cita no encontrada');
      }
      return cita;
    } catch (error) {
      console.error('Error consultando cita:', error);
      throw error;
    }
  }

  async consultarCitasPorPaciente(pacienteId) {
    try {
      return await this.citaRepository.obtenerPorPaciente(pacienteId);
    } catch (error) {
      console.error('Error consultando citas del paciente:', error);
      throw error;
    }
  }

  async consultarCitasPorMedico(medicoId) {
    try {
      return await this.citaRepository.obtenerPorMedico(medicoId);
    } catch (error) {
      console.error('Error consultando citas del médico:', error);
      throw error;
    }
  }

  // Métodos privados
  validarDatosCita(datos) {
    if (!datos.paciente_id) {
      throw new Error('ID del paciente es requerido');
    }
    if (!datos.medico_id) {
      throw new Error('ID del médico es requerido');
    }
    if (!datos.fecha_hora) {
      throw new Error('Fecha y hora son requeridas');
    }

    const fechaCita = new Date(datos.fecha_hora);
    const ahora = new Date();

    if (fechaCita <= ahora) {
      throw new Error('La fecha de la cita debe ser futura');
    }
  }

  async verificarDisponibilidadMedico(medicoId, fechaHora, citaExcluidaId = null) {
    try {
      // Verificar disponibilidad en base de datos local
      const disponible = await this.citaRepository.verificarDisponibilidad(medicoId, fechaHora);
      
      if (!disponible && citaExcluidaId) {
        // Si estamos modificando una cita, verificar si la ocupación es la misma cita
        const citaExistente = await this.citaRepository.obtenerPorId(citaExcluidaId);
        if (citaExistente && citaExistente.medico_id === medicoId && 
            citaExistente.fecha_hora === fechaHora) {
          return true; // Es la misma cita, está disponible
        }
      }

      if (!disponible) {
        return false;
      }

      // Verificar con el servicio de médicos si está disponible
      try {
        const medicosService = process.env.MEDICOS_SERVICE || 'http://localhost:3002';
        const response = await axios.get(
          `${medicosService}/api/medicos/${medicoId}/disponibilidad`,
          {
            params: { fecha_hora: fechaHora },
            timeout: 5000
          }
        );
        
        return response.data.disponible;
      } catch (error) {
        console.warn('No se pudo verificar disponibilidad con servicio de médicos:', error.message);
        // En caso de error del servicio, permitir la cita (graceful degradation)
        return true;
      }
    } catch (error) {
      console.error('Error verificando disponibilidad:', error);
      throw error;
    }
  }

  async crearTurnoExtra(medicoId, fechaHoraOriginal) {
    try {
      console.log(`Intentando crear turno extra para médico ${medicoId} en fecha ${fechaHoraOriginal}`);
      
      const fecha = new Date(fechaHoraOriginal);
      const horarios = [
        { minutos: 30, descripcion: '30 minutos después' },
        { minutos: 60, descripcion: '1 hora después' },
        { minutos: -30, descripcion: '30 minutos antes' },
        { minutos: 90, descripcion: '1.5 horas después' },
        { minutos: -60, descripcion: '1 hora antes' }
      ];

      // Intentar horarios alternativos
      for (const horario of horarios) {
        const nuevaFecha = new Date(fecha.getTime() + (horario.minutos * 60000));
        
        // Verificar que la nueva fecha sea futura
        if (nuevaFecha <= new Date()) {
          continue;
        }

        // Verificar disponibilidad del nuevo horario
        const disponible = await this.verificarDisponibilidadMedico(medicoId, nuevaFecha.toISOString().slice(0, 19).replace('T', ' '));
        if (disponible) {
          const fechaFormateada = nuevaFecha.toISOString().slice(0, 19).replace('T', ' ');
          console.log(`Turno extra encontrado: ${fechaFormateada} (${horario.descripcion})`);
          return {
            fecha_hora: fechaFormateada,
            tipo: 'extra',
            descripcion: horario.descripcion
          };
        }
      }

      console.log('No se pudo crear turno extra - sin horarios disponibles');
      return null;
    } catch (error) {
      console.error('Error creando turno extra:', error);
      return null;
    }
  }
}

module.exports = AgendamientoService;
