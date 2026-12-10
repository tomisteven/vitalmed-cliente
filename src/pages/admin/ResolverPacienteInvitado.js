import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaExclamationTriangle, FaUserClock } from "react-icons/fa";
import { TurnosApi } from "../../api/Turnos";
import "./ResolverPacienteInvitado.css";

const turnosApi = new TurnosApi();

export default function ResolverPacienteInvitado() {
  const { turnoId } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;

    const resolver = async () => {
      if (!turnoId) {
        setError("No se indicó el turno del paciente.");
        return;
      }

      try {
        const data = await turnosApi.vincularPacienteInvitado(turnoId);
        if (!activo) return;

        if (data?.pacienteId) {
          navigate(`/paciente/${data.pacienteId}`, { replace: true });
        } else {
          setError("No se pudo obtener la ficha del paciente.");
        }
      } catch (err) {
        if (!activo) return;
        setError(
          err.message || "No se pudo abrir la ficha del paciente invitado."
        );
      }
    };

    resolver();

    return () => {
      activo = false;
    };
  }, [turnoId, navigate]);

  return (
    <div className="resolver-paciente-page">
      <div className="resolver-paciente-card">
        {error ? (
          <>
            <span className="resolver-paciente-icon error">
              <FaExclamationTriangle />
            </span>
            <h1>No se pudo abrir la ficha</h1>
            <p>{error}</p>
            <Link className="resolver-paciente-link" to="/admin/bandeja-del-dia">
              Volver a la bandeja
            </Link>
          </>
        ) : (
          <>
            <span className="resolver-paciente-icon">
              <FaUserClock />
            </span>
            <div className="resolver-paciente-spinner" />
            <h1>Abriendo ficha del paciente...</h1>
            <p>Estamos vinculando los datos del paciente invitado.</p>
          </>
        )}
      </div>
    </div>
  );
}
