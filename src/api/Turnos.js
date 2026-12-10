import { ENV } from "../utils/constants";

const leerJson = async (response, mensajeError) => {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    if (response.status === 404) {
      throw new Error(
        "El servidor no tiene disponible este módulo. Actualizá y desplegá la última versión del backend."
      );
    }
    throw new Error(
      mensajeError || "El servidor devolvió una respuesta inválida."
    );
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || mensajeError || "Error en la solicitud");
  }

  return result;
};

export class TurnosApi {
  url = ENV.URL + "/api/";

  /**
   * Crear disponibilidad de turnos para un médico
   * @param {string} doctorId - ID del doctor
   * @param {Array<string>} horarios - Array de fechas en formato ISO
   * @param {string} estudioId - ID del estudio (opcional, un solo estudio por llamada)
   */
  async crearDisponibilidad(doctorId, horarios, estudioId = null) {
    try {
      const body = { doctorId, horarios };
      if (estudioId) {
        body.estudioId = estudioId;
      }

      const response = await fetch(this.url + "turnos/disponibilidad", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(result.message || "Error al crear disponibilidad");
      }
      return result;
    } catch (error) {
      console.error("Error en crearDisponibilidad:", error);
      throw error;
    }
  }

  /**
   * Buscar turnos con filtros opcionales
   * @param {Object} filtros - Objeto con filtros opcionales
   * @param {string} filtros.estado - Estado del turno
   * @param {string} filtros.doctorId - ID del doctor
   * @param {string} filtros.especialidad - Especialidad médica
   * @param {string} filtros.fecha - Fecha en formato YYYY-MM-DD
   */
  async buscarTurnos(filtros = {}) {
    try {
      const queryParams = new URLSearchParams();

      if (filtros.estado) queryParams.append("estado", filtros.estado);
      if (filtros.doctorId) queryParams.append("doctorId", filtros.doctorId);
      if (filtros.especialidad) queryParams.append("especialidad", filtros.especialidad);
      if (filtros.fecha) queryParams.append("fecha", filtros.fecha);

      const queryString = queryParams.toString();
      const url = this.url + "turnos" + (queryString ? `?${queryString}` : "");

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al buscar turnos");
      }
      return result;
    } catch (error) {
      console.error("Error en buscarTurnos:", error);
      throw error;
    }
  }

  /**
   * Reservar un turno disponible
   * @param {string} turnoId - ID del turno
   * @param {string} pacienteId - ID del paciente
   * @param {string} motivoConsulta - Motivo de la consulta
   * @param {string} estudioId - ID del estudio seleccionado
   */
  async reservarTurno(turnoId, pacienteId, motivoConsulta, estudioId = null, telefono = null) {
    try {
      const body = { pacienteId, motivoConsulta };
      if (estudioId) {
        body.estudioId = estudioId;
      }
      if (telefono) {
        body.telefono = telefono;
      }

      const response = await fetch(this.url + `turnos/reservar/${turnoId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(result.message || "Error al reservar turno");
      }
      return result;
    } catch (error) {
      console.error("Error en reservarTurno:", error);
      throw error;
    }
  }

  /**
   * Obtener todos los turnos de un paciente
   * @param {string} pacienteId - ID del paciente
   */
  async obtenerMisTurnos(pacienteId) {
    try {
      const response = await fetch(this.url + `turnos/mis-turnos/${pacienteId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al obtener turnos");
      }
      return result;
    } catch (error) {
      console.error("Error en obtenerMisTurnos:", error);
      throw error;
    }
  }

  /**
   * Cancelar un turno (vuelve a estado disponible)
   * @param {string} turnoId - ID del turno
   * @param {string} motivo - Motivo de cancelación
   */
  async cancelarTurno(turnoId, motivo) {
    try {
      const response = await fetch(this.url + `turnos/cancelar/${turnoId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify({ motivo }),
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al cancelar turno");
      }
      return result;
    } catch (error) {
      console.error("Error en cancelarTurno:", error);
      throw error;
    }
  }

  /**
   * Eliminar un turno permanentemente
   * @param {string} turnoId - ID del turno a eliminar
   */
  async eliminarTurno(turnoId) {
    try {
      const response = await fetch(this.url + `turnos/${turnoId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al eliminar turno");
      }
      return result;
    } catch (error) {
      console.error("Error en eliminarTurno:", error);
      throw error;
    }
  }

  /**
   * Reservar turno como invitado (sin registro)
   * @param {string} turnoId - ID del turno
   * @param {Object} datos - Datos del invitado
   * @param {string} datos.dni - DNI del invitado
   * @param {string} datos.nombre - Nombre completo del invitado
   * @param {string} datos.telefono - Teléfono del invitado
   * @param {string} datos.motivoConsulta - Motivo de la consulta (opcional)
   * @param {string} datos.estudioId - ID del estudio seleccionado (opcional)
   */
  async reservarTurnoInvitado(turnoId, datos) {
    try {
      const response = await fetch(this.url + `turnos/reservar-invitado/${turnoId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify(datos),
      });

      const result = await response.json();
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(result.message || "Error al reservar turno");
      }
      return result;
    } catch (error) {
      console.error("Error en reservarTurnoInvitado:", error);
      throw error;
    }
  }

  /**
   * Subir archivo adjunto a un turno
   * @param {string} turnoId - ID del turno
   * @param {File} archivo - Archivo a subir
   * @param {string} nombreArchivo - Nombre descriptivo del archivo
   */
  async subirArchivoTurno(turnoId, archivo, nombreArchivo = "") {
    try {
      const formData = new FormData();
      formData.append("archivo", archivo);
      if (nombreArchivo) {
        formData.append("nombreArchivo", nombreArchivo);
      }

      const response = await fetch(this.url + `turnos/${turnoId}/archivo`, {
        method: "POST",
        headers: {
          Authorization: "vitalmed0258525",
        },
        body: formData,
      });

      const result = await response.json();
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(result.message || "Error al subir archivo");
      }
      return result;
    } catch (error) {
      console.error("Error en subirArchivoTurno:", error);
      throw error;
    }
  }

  /**
   * Eliminar archivos adjuntos de un turno
   * @param {string} turnoId - ID del turno
   * @param {string} archivoId - ID del archivo a eliminar
   */
  async eliminarArchivoTurno(turnoId, archivoId) {
    try {
      const response = await fetch(this.url + `turnos/${turnoId}/archivo/${archivoId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al eliminar archivo");
      }
      return result;
    } catch (error) {
      console.error("Error en eliminarArchivoTurno:", error);
      throw error;
    }
  }

  /**
   * Eliminar múltiples turnos permanentemente
   * @param {Array<string>} ids - Array de IDs de turnos a eliminar
   */
  async eliminarTurnosMasivo(ids) {
    try {
      const response = await fetch(this.url + "turnos-masivo", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify({ ids }),
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al eliminar turnos masivamente");
      }
      return result;
    } catch (error) {
      console.error("Error en eliminarTurnosMasivo:", error);
      throw error;
    }
  }

  /**
   * Actualizar cualquier campo de un turno (Admin/Secretaria)
   * @param {string} turnoId - ID del turno a actualizar
   * @param {Object} datos - Campos a actualizar (fecha, doctor, paciente, pacienteNoRegistrado, estudio, estado, comentarios, motivoConsulta)
   */
  async actualizarTurno(turnoId, datos) {
    try {
      const response = await fetch(this.url + `turnos/${turnoId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify(datos),
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al actualizar turno");
      }
      return result;
    } catch (error) {
      console.error("Error en actualizarTurno:", error);
      throw error;
    }
  }

  /**
   * Limpiar/Vaciar múltiples turnos (vuelven a estado disponible)
   * @param {Array<string>} ids - Array de IDs de turnos a limpiar
   */
  async limpiarTurnosMasivo(ids) {
    try {
      const response = await fetch(this.url + "turnos-masivo/limpiar", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify({ ids }),
      });

      const result = await response.json();
      if (response.status !== 200) {
        throw new Error(result.message || "Error al limpiar turnos masivamente");
      }
      return result;
    } catch (error) {
      console.error("Error en limpiarTurnosMasivo:", error);
      throw error;
    }
  }

  /**
   * Obtener la bandeja de pacientes del día (citas de hoy + informes pendientes)
   */
  async obtenerBandejaDelDia() {
    try {
      const response = await fetch(this.url + "turnos/bandeja-hoy", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      return await leerJson(response, "Error al obtener la bandeja del día");
    } catch (error) {
      console.error("Error en obtenerBandejaDelDia:", error);
      throw error;
    }
  }

  /**
   * Registrar una visita sin turno para un paciente ya registrado
   * @param {Object} datos - pacienteId, estudioId, doctorId, motivoConsulta, estadoAtencion
   */
  async crearVisitaSinTurno(datos) {
    try {
      const response = await fetch(this.url + "turnos/visita-sin-turno", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
        body: JSON.stringify(datos),
      });

      return await leerJson(
        response,
        "Error al registrar la visita sin turno"
      );
    } catch (error) {
      console.error("Error en crearVisitaSinTurno:", error);
      throw error;
    }
  }

  /**
   * Obtener la bandeja paralela de pacientes que concurrieron a una cita
   */
  async obtenerBandejaAtendidos() {
    try {
      const response = await fetch(this.url + "turnos/bandeja-atendidos", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "vitalmed0258525",
        },
      });

      return await leerJson(
        response,
        "Error al obtener la bandeja de pacientes atendidos"
      );
    } catch (error) {
      console.error("Error en obtenerBandejaAtendidos:", error);
      throw error;
    }
  }

  /**
   * Vincula un turno de paciente invitado con una ficha de paciente.
   * Devuelve el ID de la ficha para abrir su historial completo.
   * @param {string} turnoId - ID del turno/cita
   */
  async vincularPacienteInvitado(turnoId) {
    try {
      const response = await fetch(
        this.url + `turnos/${turnoId}/vincular-paciente`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "vitalmed0258525",
          },
        }
      );

      return await leerJson(
        response,
        "No se pudo abrir la ficha del paciente invitado."
      );
    } catch (error) {
      console.error("Error en vincularPacienteInvitado:", error);
      throw error;
    }
  }

  /**
   * Actualizar el estado de atención de una cita
   * @param {string} turnoId - ID del turno/cita
   * @param {string} estadoAtencion - agendado | en_consulta | pendiente_informe | informe_completado | no_asistio
   */
  async actualizarEstadoAtencion(turnoId, estadoAtencion) {
    try {
      const response = await fetch(
        this.url + `turnos/${turnoId}/estado-atencion`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "vitalmed0258525",
          },
          body: JSON.stringify({ estadoAtencion }),
        }
      );

      return await leerJson(
        response,
        "Error al actualizar el estado de atención"
      );
    } catch (error) {
      console.error("Error en actualizarEstadoAtencion:", error);
      throw error;
    }
  }
}
