import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  FaPhone,
  FaEnvelope,
  FaDownload,
  FaPlus,
  FaCalendarAlt,
  FaUserMd,
  FaTimes,
  FaIdCard,
  FaFolder,
  FaFolderOpen,
  FaFileAlt,
  FaFilePdf,
  FaFileImage,
  FaFileVideo,
  FaFileExcel,
  FaFileWord,
  FaEye,
  FaPlay,
  FaPlayCircle,
  FaImages,
  FaChevronLeft,
  FaChevronRight,
  FaCalendarCheck,
  FaClock,
  FaStethoscope,
  FaNotesMedical,
  FaHistory,
  FaPencilAlt,
  FaCheck,
} from "react-icons/fa";
import { MdDeleteForever } from "react-icons/md";
import Swal from "sweetalert2";
import ToastMessage from "../../utils/ToastMessage";
import Loader from "../../utils/Loader";
import Breadcrumbs from "../../utils/Breadcums";
import { usePaciente } from "../../hooks/usePacienteIndividual";
import ModalAsignarDoctor from "../../Components/ModalAsignarDoctor";
import { LoaderIcon } from "react-hot-toast";
import ModalNota from "../../Components/ModalNota";
import ModalEnviarInforme from "../../Components/Admin/ModalEnviarInforme";
import { PacienteApi } from "../../api/Paciente";
import "./VerPaciente.css";

const pacienteApi = new PacienteApi();

const escapeHtml = (text = "") =>
  String(text).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char];
  });

const ESTADO_TURNO_LABEL = {
  disponible: "Disponible",
  reservado: "Reservado",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

const esImagenArchivo = (archivo) => {
  const url = String(archivo?.urlArchivo || "").toLowerCase();
  return [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"].some((extension) =>
    url.includes(extension)
  );
};

const obtenerExtensionArchivo = (url = "") => {
  const limpia = String(url).split("?")[0].split("#")[0];
  const partes = limpia.split(".");
  return partes.length > 1 ? partes.pop().toLowerCase() : "";
};

const esVideoNoPrevisualizable = (url) =>
  ["avi", "mkv", "mov"].includes(obtenerExtensionArchivo(url));

export default function VerPaciente() {
  const [toast, setToast] = useState(null);
  const [modalAsignarDoctorOpen, setModalAsignarDoctorOpen] = useState(false);
  const [notaModalOpen, setNotaModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [nuevaNota, setNuevaNota] = useState({ nota: "", author: "" });
  const [doctoresList, setDoctoresList] = useState([]);
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [carouselImages, setCarouselImages] = useState([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [editNotaModal, setEditNotaModal] = useState(null); // { _id, nota }

  const userLogueado = JSON.parse(localStorage.getItem("userLog"));
  const userID = userLogueado?.usuario?._id || userLogueado?._id;
  const userRole = (userLogueado?.rol || userLogueado?.usuario?.rol)?.toLowerCase();

  const showToast = (message, type) => setToast({ message, type });

  const {
    state,
    dispatch,
    user,
    handleUpload,
    setNombreArchivo,
    setArchivos,
    setNota,
    loading,
    editarNota,
    eliminarNota,
    eliminarDoctorDelPaciente,
    fetchDoctores,
    eliminarArchivo,
    renombrarCarpeta,
    eliminarCarpeta,
    actualizarEmailPaciente,
  } = usePaciente({ showToast });

  const handleOpenModalDoctor = async () => {
    setModalAsignarDoctorOpen(true);
    if (doctoresList.length === 0) {
      const doctores = await fetchDoctores();
      setDoctoresList(doctores || []);
    }
  };

  const handleGuardarNota = () => {
    if (!nuevaNota.nota || !nuevaNota.author) {
      showToast("Completa todos los campos", "error");
      return;
    }
    setNota(nuevaNota);
    setNuevaNota({ nota: "", author: "" });
    setNotaModalOpen(false);
    showToast("Nota guardada correctamente", "success");
  };

  const handleGuardarEdicionNota = async () => {
    if (!editNotaModal?.nota?.trim()) {
      showToast("La nota no puede estar vacía", "error");
      return;
    }
    await editarNota(editNotaModal._id, editNotaModal.nota);
    setEditNotaModal(null);
  };

  const handleRenombrarCarpeta = async (doc) => {
    const { value: nuevoNombre } = await Swal.fire({
      title: "Renombrar carpeta",
      input: "text",
      inputValue: doc.nombreArchivo,
      inputLabel: "Nuevo nombre de la carpeta",
      inputPlaceholder: "Ej: Estudios 2026",
      showCancelButton: true,
      confirmButtonText: "Guardar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#653057",
      inputValidator: (value) => {
        if (!value || !value.trim()) return "Debe ingresar un nombre";
        const nombre = value.trim();
        if (nombre === doc.nombreArchivo)
          return "El nombre debe ser diferente al actual";
        const existe = state.documentos.some(
          (carpeta) =>
            carpeta.nombreArchivo === nombre &&
            carpeta.nombreArchivo !== doc.nombreArchivo
        );
        if (existe) return "Ya existe una carpeta con ese nombre";
        return null;
      },
    });

    if (!nuevoNombre) return;

    await renombrarCarpeta(doc.nombreArchivo, nuevoNombre.trim());
  };

  const handleEliminarCarpeta = async (doc) => {
    const totalArchivos = doc.archivos.length;
    const archivosVisibles = doc.archivos.slice(0, 5);
    const listaArchivos = archivosVisibles
      .map(
        (archivo) =>
          `<li>${escapeHtml(archivo.originalFilename || archivo.nombreArchivo || "Archivo")}</li>`
      )
      .join("");
    const restantes =
      totalArchivos > archivosVisibles.length
        ? `<li>... y ${totalArchivos - archivosVisibles.length} archivo(s) más</li>`
        : "";

    const result = await Swal.fire({
      title: "¿Eliminar carpeta completa?",
      html: `
        <p>Se eliminará la carpeta <strong>${escapeHtml(doc.nombreArchivo)}</strong> y sus <strong>${totalArchivos} archivo(s)</strong>.</p>
        <ul style="text-align:left; max-height:150px; overflow:auto; margin:10px 0 0; padding-left:20px; font-size:0.9rem;">
          ${listaArchivos}${restantes}
        </ul>
        <p style="margin-top:12px; color:#b91c1c;"><strong>Esta acción no se puede deshacer.</strong></p>
      `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Sí, eliminar carpeta",
      cancelButtonText: "Cancelar",
    });

    if (!result.isConfirmed) return;

    await eliminarCarpeta(doc.nombreArchivo);
  };

  const pdfsPaciente = useMemo(() => {
    const desdeCarpetas = [];
    (state.documentos || []).forEach((carpeta) => {
      (carpeta.archivos || []).forEach((archivo) => {
        const url = (archivo.urlArchivo || "").toLowerCase();
        const nombre = (
          archivo.originalFilename ||
          archivo.nombreArchivo ||
          ""
        ).toLowerCase();
        if (url.includes(".pdf") || nombre.endsWith(".pdf")) {
          desdeCarpetas.push({
            ...archivo,
            nombreMostrar:
              archivo.originalFilename ||
              archivo.nombreArchivo ||
              "Documento.pdf",
            origen: `Carpeta: ${carpeta.nombreArchivo || "Sin nombre"}`,
          });
        }
      });
    });

    const desdeTurnos = [];
    (state.turnosAsignados || []).forEach((turno) => {
      (turno.archivosAdjuntos || []).forEach((archivo) => {
        const url = (archivo.urlArchivo || "").toLowerCase();
        const nombre = (
          archivo.nombreArchivo ||
          archivo.originalFilename ||
          ""
        ).toLowerCase();
        const tipo = (archivo.tipoArchivo || "").toLowerCase();
        if (tipo === "pdf" || url.includes(".pdf") || nombre.endsWith(".pdf")) {
          desdeTurnos.push({
            ...archivo,
            nombreMostrar:
              archivo.nombreArchivo ||
              archivo.originalFilename ||
              "Documento.pdf",
            origen: `Turno: ${new Date(turno.fecha).toLocaleDateString("es-ES")}`,
          });
        }
      });
    });

    return [...desdeCarpetas, ...desdeTurnos];
  }, [state.documentos, state.turnosAsignados]);

  // Filter for future appointments only
  const futureAppointments = useMemo(() => {
    if (!state.turnosAsignados) return [];
    const now = new Date();
    return state.turnosAsignados.filter((turno) => {
      const fechaTurno = new Date(turno.fecha);
      return fechaTurno >= now;
    });
  }, [state.turnosAsignados]);

  const openCarousel = (images = [], startIndex = 0) => {
    setCarouselImages(images);
    setCarouselIndex(startIndex);
    setCarouselOpen(true);
  };

  const abrirCarruselCarpeta = (doc) => {
    const imagenes = (doc.archivos || [])
      .filter(esImagenArchivo)
      .map((archivo) => ({
        ...archivo,
        folderName: doc.nombreArchivo || "Sin nombre",
      }));

    if (imagenes.length > 0) {
      openCarousel(imagenes);
    }
  };

  const calcularEdad = (fechaNacimiento) => {
    if (!fechaNacimiento) return null;
    const today = new Date();
    const birthDate = new Date(fechaNacimiento);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const age = state.paciente ? calcularEdad(state.paciente.fechaNacimiento) : null;
  const puedeVerNotas = user.rol?.toLowerCase() !== "paciente";
  const puedeVerDocumentos =
    userRole === "secretaria" ||
    userRole === "paciente" ||
    (userRole === "doctor" &&
      state.doctores.some((doctor) => doctor._id === userID));

  if (!state.paciente) return <Loader />;

  return (
    <div className="ver-paciente-page">
      <Breadcrumbs />

      {/* Header con información del paciente */}
      <div className="patient-header-card">
        <div className="patient-avatar-section">
          <div className="avatar-wrapper">
            <div className="patient-avatar-initials">
              {(() => {
                const nombre = state.paciente.nombre || "";
                const partes = nombre.trim().split(" ");
                const iniciales = partes.length >= 2
                  ? (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
                  : partes[0] ? partes[0].substring(0, 2).toUpperCase() : "??";
                return iniciales;
              })()}
            </div>
          </div>
          <div className="patient-basic-info">
            <span className="patient-eyebrow">Ficha del paciente</span>
            <h1 className="patient-name">{state.paciente.nombre || "No especifica"}</h1>
            <div className="patient-dni">
              <FaIdCard />
              <span>{state.paciente.dni ? `CI: ${state.paciente.dni}` : "Sin CI"}</span>
            </div>
          </div>
        </div>

        <div className="patient-contact-grid">
          <div className="contact-item">
            <div className="contact-icon">
              <FaPhone />
            </div>
            <div className="contact-details">
              <span className="contact-label">Teléfono</span>
              <span className="contact-value">{state.paciente.telefono || "No especifica"}</span>
            </div>
          </div>

          <div className="contact-item">
            <div className="contact-icon">
              <FaEnvelope />
            </div>
            <div className="contact-details">
              <span className="contact-label">Email</span>
              <span className="contact-value">{state.paciente.email || "No especifica"}</span>
            </div>
          </div>

          <div className="contact-item">
            <div className="contact-icon">
              <FaCalendarAlt />
            </div>
            <div className="contact-details">
              <span className="contact-label">Fecha de Nacimiento / Edad</span>
              <span className="contact-value">
                {state.paciente.fechaNacimiento
                  ? `${new Date(state.paciente.fechaNacimiento).toLocaleDateString()} (${age} años)`
                  : "No especifica"}
              </span>
            </div>
          </div>

          <div className="contact-item">
            <div className="contact-icon">
              <FaCalendarAlt />
            </div>
            <div className="contact-details">
              <span className="contact-label">Fecha de Registro</span>
              <span className="contact-value">
                {state.paciente.created_at
                  ? new Date(state.paciente.created_at).toLocaleDateString()
                  : "No especifica"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Resumen rápido del paciente */}
      <div className="patient-stats-strip">
        <div className="patient-stat">
          <div className="patient-stat-icon">
            <FaCalendarCheck />
          </div>
          <div className="patient-stat-info">
            <span className="patient-stat-value">{futureAppointments.length}</span>
            <span className="patient-stat-label">Turnos próximos</span>
          </div>
        </div>
        <div className="patient-stat">
          <div className="patient-stat-icon">
            <FaUserMd />
          </div>
          <div className="patient-stat-info">
            <span className="patient-stat-value">{state.doctores?.length || 0}</span>
            <span className="patient-stat-label">Doctores asignados</span>
          </div>
        </div>
        {puedeVerDocumentos && (
          <div className="patient-stat">
            <div className="patient-stat-icon">
              <FaFolder />
            </div>
            <div className="patient-stat-info">
              <span className="patient-stat-value">
                {state.documentos?.reduce(
                  (total, carpeta) => total + (carpeta.archivos?.length || 0),
                  0
                ) || 0}
              </span>
              <span className="patient-stat-label">Documentos</span>
            </div>
          </div>
        )}
        {puedeVerNotas && (
          <div className="patient-stat">
            <div className="patient-stat-icon">
              <FaNotesMedical />
            </div>
            <div className="patient-stat-info">
              <span className="patient-stat-value">
                {state.paciente.notas?.length || 0}
              </span>
              <span className="patient-stat-label">Notas médicas</span>
            </div>
          </div>
        )}
      </div>

      {/* Sección de Doctores y Notas */}
      <div className="info-cards-grid">
        {/* Card de Doctores */}
        <div className="info-card doctors-card">
          <div className="card-header">
            <h3>
              <FaUserMd /> Doctores Asignados
            </h3>
            {user.rol?.toLowerCase() !== "paciente" && user.rol?.toLowerCase() !== "doctor" && (
              <button className="btn-add-small" onClick={handleOpenModalDoctor}>
                <FaPlus /> Agregar
              </button>
            )}
          </div>

          <div className="card-content">
            {state.doctores && state.doctores.length > 0 ? (
              <div className="doctors-list">
                {state.doctores.map((doctor) => (
                  <div className="doctor-item" key={doctor._id}>
                    <div className="doctor-info">
                      <FaUserMd className="doctor-icon" />
                      <span className="doctor-name">{doctor.nombre || "No especifica"}</span>
                    </div>
                    {user.rol?.toLowerCase() !== "paciente" && (
                      <button
                        className="btn-remove-doctor"
                        onClick={() => eliminarDoctorDelPaciente(doctor._id)}
                        disabled={loading}
                      >
                        {loading ? <LoaderIcon style={{ width: "15px", height: "15px" }} /> : <FaTimes />}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-message">No hay doctores asignados</p>
            )}
          </div>
        </div>

        {/* Card de Notas */}
        {puedeVerNotas && (
          <div className="info-card notes-card">
            <div className="card-header">
              <h3>
                📝 Notas Médicas
              </h3>
              {user.rol !== "doctor" && (
                <button className="btn-add-small" onClick={() => setNotaModalOpen(true)}>
                  <FaPlus /> Agregar
                </button>
              )}
            </div>

            <div className="card-content">
              {state.paciente.notas && state.paciente.notas.length > 0 ? (
                <div className="notes-list">
                  {state.paciente.notas.map((nota, index) => (
                    <div className="note-item" key={index}>
                      <div className="note-header">
                        <span className="note-author">{nota.author}</span>
                        <span className="note-date">
                          {new Date(nota.fecha).toLocaleDateString()}
                        </span>
                        {user.rol !== "doctor" && (
                          <div className="nota-actions">
                            <button
                              className="btn-edit-nota"
                              title="Editar nota"
                              onClick={() =>
                                setEditNotaModal({ _id: nota._id, nota: nota.nota })
                              }
                            >
                              <FaPencilAlt />
                            </button>
                            <button
                              className="btn-delete-nota"
                              title="Eliminar nota"
                              onClick={() => {
                                if (window.confirm("¿Seguro que deseas eliminar esta nota?")) {
                                  eliminarNota(nota._id);
                                }
                              }}
                              disabled={loading}
                            >
                              <MdDeleteForever />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="note-content">{nota.nota || "No especifica"}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty-message">No hay notas registradas</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sección de Turnos */}
      <div className="patient-appointments-section">
        <div className="section-header">
          <h2>
            <FaCalendarCheck /> Próximos Turnos
          </h2>
        </div>
        {futureAppointments && futureAppointments.length > 0 ? (
          <div className="appointments-grid">
            {futureAppointments.map((turno) => (
              <div key={turno._id} className={`appointment-card ${turno.estado}`}>
                <div className="appointment-date-badge">
                  <span className="month">{new Date(turno.fecha).toLocaleDateString("es-ES", { month: "short" }).toUpperCase()}</span>
                  <span className="day">{new Date(turno.fecha).getDate()}</span>
                </div>
                <div className="appointment-details-main">
                  <div className="appointment-time-row">
                    <div className="time-info">
                      <FaClock /> <span>{new Date(turno.fecha).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                    <span className={`status-badge-inline ${turno.estado}`}>
                      {ESTADO_TURNO_LABEL[turno.estado] || turno.estado}
                    </span>
                  </div>
                  <h4 className="appointment-study">
                    <FaStethoscope /> {turno.estudio?.tipo || "Estudio no especificado"}
                  </h4>
                  <div className="appointment-doctor-row">
                    <FaUserMd /> <span>{turno.doctor?.nombre || "Sin doctor asignado"}</span>
                  </div>
                  {turno.motivoConsulta && (
                    <div className="appointment-reason">
                      <FaNotesMedical /> <strong>Motivo:</strong> {turno.motivoConsulta}
                    </div>
                  )}
                  {turno.comentarios && (
                    <div className="appointment-comments">
                      <FaHistory /> <strong>Obs:</strong> {turno.comentarios}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-message-no-card">No hay próximos turnos programados.</p>
        )}
      </div>


      {/* Sección de Documentos */}
      {puedeVerDocumentos && (
          <div className="documents-section">
            <div className="section-header">
              <h2>
                <FaFolder /> Documentos del Paciente
              </h2>
              <div className="section-header-actions">
                {userLogueado.rol?.toLowerCase() !== "paciente" && (
                  <>
                    <button
                      type="button"
                      className="btn-email-doc"
                      onClick={() => setEmailModalOpen(true)}
                      title="Enviar informe por correo"
                    >
                      <FaEnvelope /> Enviar por correo
                    </button>
                    <button
                      className="btn-upload-doc"
                      onClick={() => {
                        setNombreArchivo("");
                        setArchivos([]);
                        dispatch({ type: "TOGGLE_MODAL" });
                      }}
                    >
                      <FaPlus /> Subir Documentos
                    </button>
                  </>
                )}
              </div>
            </div>

            {state.documentos.length > 0 ? (
              <div className="folders-grid">
                {state.documentos.map((doc, index) => (
                  <FolderCard
                    key={index}
                    doc={doc}
                    dispatch={dispatch}
                    setNombreArchivo={setNombreArchivo}
                    eliminarArchivo={eliminarArchivo}
                    loading={loading}
                    userLogueado={userLogueado}
                    onRenombrarCarpeta={handleRenombrarCarpeta}
                    onEliminarCarpeta={handleEliminarCarpeta}
                    onOpenCarousel={abrirCarruselCarpeta}
                    pacienteId={state.paciente._id}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-documents">
                <FaFileAlt />
                <p>No hay documentos disponibles</p>
              </div>
            )}
          </div>
        )}

      {/* Modal de Subir Archivos */}
      {state.modalOpen && (
        <div className="modal-overlay" onClick={() => dispatch({ type: "TOGGLE_MODAL" })}>
          <div className="modal-upload" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-upload">
              <h3>Subir Documentos</h3>
              <FaTimes
                className="close-icon"
                onClick={() => dispatch({ type: "TOGGLE_MODAL" })}
              />
            </div>

            <div className="modal-body-upload">
              <div className="form-group-upload">
                <label className="label-upload">Nombre de la Carpeta</label>
                <input
                  type="text"
                  placeholder="Ej: Estudios de Laboratorio"
                  value={state.nombreArchivo}
                  onChange={(e) => setNombreArchivo(e.target.value)}
                />
              </div>

              <div className="form-group-upload">
                <label>Seleccionar Archivos</label>
                <input
                  type="file"
                  multiple
                  onChange={(e) =>
                    setArchivos([
                      ...state.archivos,
                      ...Array.from(e.target.files),
                    ])
                  }
                  className="file-input"
                />
              </div>

              {state.archivos.length > 0 && (
                <div className="files-preview">
                  <strong>Archivos seleccionados: {state.archivos.length}</strong>
                  <ul className="files-list">
                    {state.archivos.map((file, index) => (
                      <li key={index} className="file-item">
                        <span>{file.name}</span>
                        <button
                          className="btn-remove-file"
                          onClick={() => {
                            const nuevos = [...state.archivos];
                            nuevos.splice(index, 1);
                            setArchivos(nuevos);
                          }}
                        >
                          <FaTimes />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button className="btn-submit-upload" onClick={handleUpload} disabled={state.loadingFile}>
                {state.loadingFile ? (
                  <>
                    <LoaderIcon className="loader-icon-small" />
                    <span>Subiendo...</span>
                  </>
                ) : (
                  <>
                    <FaPlus />
                    <span>Subir Archivos</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modales */}
      {notaModalOpen && (
        <ModalNota
          onClose={() => setNotaModalOpen(false)}
          showToast={showToast}
          setNotaModalOpen={setNotaModalOpen}
          nuevaNota={nuevaNota}
          setNuevaNota={setNuevaNota}
          handleGuardarNota={handleGuardarNota}
        />
      )}

      {emailModalOpen && (
        <ModalEnviarInforme
          open={emailModalOpen}
          onClose={() => setEmailModalOpen(false)}
          paciente={state.paciente}
          archivos={pdfsPaciente}
          onEmailGuardado={actualizarEmailPaciente}
        />
      )}

      {modalAsignarDoctorOpen && (
        <ModalAsignarDoctor
          showToast={showToast}
          doctoresPaciente={state.doctores}
          id={state.paciente._id}
          doctores={doctoresList}
          modalAsignarDoctorOpen={modalAsignarDoctorOpen}
          setModalAsignarDoctorOpen={setModalAsignarDoctorOpen}
          onClose={() => setModalAsignarDoctorOpen(false)}
        />
      )}

      {/* Modal Editar Nota */}
      {editNotaModal && (
        <div className="modal-overlay" onClick={() => setEditNotaModal(null)}>
          <div className="modal-upload" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-upload">
              <h3>Editar Nota</h3>
              <FaTimes
                className="close-icon"
                onClick={() => setEditNotaModal(null)}
              />
            </div>
            <div className="modal-body-upload">
              <div className="form-group-upload">
                <label className="label-upload">Contenido de la nota</label>
                <textarea
                  rows={5}
                  className="form-textarea"
                  value={editNotaModal.nota}
                  onChange={(e) =>
                    setEditNotaModal((prev) => ({ ...prev, nota: e.target.value }))
                  }
                />
              </div>
              <button
                className="btn-submit-upload"
                onClick={handleGuardarEdicionNota}
                disabled={loading}
              >
                <FaCheck />
                <span>Guardar cambios</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <ToastMessage
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Image Carousel Modal */}
      {carouselOpen && carouselImages.length > 0 && (
        <ImageCarouselModal
          images={carouselImages}
          currentIndex={carouselIndex}
          setCurrentIndex={setCarouselIndex}
          onClose={() => {
            setCarouselOpen(false);
            setCarouselImages([]);
          }}
        />
      )}
    </div>
  );
}

// Componente de Carpeta Rediseñado
const FolderCard = ({
  doc,
  dispatch,
  setNombreArchivo,
  eliminarArchivo,
  loading,
  userLogueado,
  onRenombrarCarpeta,
  onEliminarCarpeta,
  onOpenCarousel,
  pacienteId,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [videoPreview, setVideoPreview] = useState(null);
  const imagenesCarpeta = (doc.archivos || []).filter(esImagenArchivo);

  const getFileIcon = (url) => {
    const lowerUrl = url.toLowerCase();
    if (lowerUrl.includes(".pdf")) return <FaFilePdf className="file-type-icon pdf" />;
    if (lowerUrl.includes(".jpg") || lowerUrl.includes(".png") || lowerUrl.includes(".jpeg") || lowerUrl.includes(".webp") || lowerUrl.includes(".gif")) return <FaFileImage className="file-type-icon image" />;
    if (lowerUrl.includes(".mp4") || lowerUrl.includes(".mov") || lowerUrl.includes(".avi") || lowerUrl.includes(".webm")) return <FaFileVideo className="file-type-icon video" />;
    if (lowerUrl.includes(".xlsx") || lowerUrl.includes(".xls") || lowerUrl.includes(".csv")) return <FaFileExcel className="file-type-icon excel" />;
    if (lowerUrl.includes(".doc") || lowerUrl.includes(".docx")) return <FaFileWord className="file-type-icon word" />;
    return <FaFileAlt className="file-type-icon" />;
  };

  const isVideo = (url) => {
    const lowerUrl = url.toLowerCase();
    return (
      lowerUrl.includes(".mp4") ||
      lowerUrl.includes(".m4v") ||
      lowerUrl.includes(".mov") ||
      lowerUrl.includes(".avi") ||
      lowerUrl.includes(".webm") ||
      lowerUrl.includes(".mkv")
    );
  };

  const abrirVideo = (archivo) => {
    setVideoPreview({
      ...archivo,
      folderName: doc.nombreArchivo || "Sin nombre",
    });
  };

  const isImage = (url) => {
    const lowerUrl = url.toLowerCase();
    return lowerUrl.includes(".jpg") || lowerUrl.includes(".png") || lowerUrl.includes(".jpeg") || lowerUrl.includes(".webp") || lowerUrl.includes(".gif") || lowerUrl.includes(".bmp");
  };

  const isSpecialFile = (url) => {
    const lowerUrl = url.toLowerCase();
    return lowerUrl.includes(".pdf") || lowerUrl.includes(".xlsx") || lowerUrl.includes(".xls") || lowerUrl.includes(".doc") || lowerUrl.includes(".docx") || lowerUrl.includes(".dmc") || lowerUrl.includes(".csv");
  };

  return (
    <div className={`folder-card ${isOpen ? "open" : ""}`}>
      <div className="folder-header" onClick={() => setIsOpen(!isOpen)}>
        <div className="folder-title">
          {isOpen ? <FaFolderOpen className="folder-icon open" /> : <FaFolder className="folder-icon" />}
          <span>{doc.nombreArchivo || "Sin nombre"}</span>
          <span className="file-count">{doc.archivos.length} archivo(s)</span>
        </div>
        <div className="folder-actions">
          {imagenesCarpeta.length > 0 && (
            <button
              type="button"
              className="btn-folder-carousel"
              title="Ver las imágenes de esta carpeta en carrusel"
              disabled={loading}
              onClick={(e) => {
                e.stopPropagation();
                onOpenCarousel?.(doc);
              }}
            >
              <FaImages /> <span>Carrusel</span>
            </button>
          )}

          {userLogueado.rol?.toLowerCase() !== "paciente" && (
            <>
              <button
                className="btn-folder-action btn-rename-folder"
                title="Renombrar carpeta"
                disabled={loading}
                onClick={(e) => {
                  e.stopPropagation();
                  onRenombrarCarpeta(doc);
                }}
              >
                <FaPencilAlt />
              </button>
              <button
                className="btn-folder-action btn-delete-folder"
                title="Eliminar carpeta"
                disabled={loading}
                onClick={(e) => {
                  e.stopPropagation();
                  onEliminarCarpeta(doc);
                }}
              >
                <MdDeleteForever />
              </button>
              <button
                className="btn-add-to-folder"
                onClick={(e) => {
                  e.stopPropagation();
                  setNombreArchivo(doc.nombreArchivo);
                  dispatch({ type: "TOGGLE_MODAL" });
                }}
              >
                <FaPlus /> Agregar
              </button>
            </>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="folder-content">
          <div className="files-grid">
            {doc.archivos.map((archivo) => (
              <div className="file-card" key={archivo._id}>
                <div className="file-preview">
                  {isSpecialFile(archivo.urlArchivo) ? (
                    <div className="pdf-placeholder">
                      {getFileIcon(archivo.urlArchivo)}
                      <span>{archivo.urlArchivo.split('.').pop().toUpperCase()}</span>
                    </div>
                  ) : isVideo(archivo.urlArchivo) ? (
                    <div
                      className="pdf-placeholder video video-preview-trigger"
                      role="button"
                      tabIndex={0}
                      title="Ver vista previa del video"
                      onClick={(event) => {
                        event.stopPropagation();
                        abrirVideo(archivo);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          abrirVideo(archivo);
                        }
                      }}
                    >
                      <FaPlayCircle className="video-preview-play-icon" />
                      <span>
                        VIDEO{" "}
                        {obtenerExtensionArchivo(
                          archivo.urlArchivo
                        ).toUpperCase()}
                      </span>
                      <small className="video-preview-hint">Vista previa</small>
                    </div>
                  ) : (
                    <img
                      src={archivo.urlArchivo}
                      alt="Archivo"
                      className="file-thumbnail"
                      onError={(e) => {
                        console.error("Error loading image:", archivo.urlArchivo);
                        e.target.src = "https://placehold.co/400?text=Error+Cargando+Imagen";
                      }}
                    />
                  )}
                </div>

                <div className="file-info">
                  <span className="file-name">{archivo.originalFilename}</span>
                  <div className="file-actions">
                    <button
                      onClick={() => {
                        if (isVideo(archivo.urlArchivo)) {
                          abrirVideo(archivo);
                        } else {
                          window.open(archivo.urlArchivo, "_blank");
                        }
                      }}
                      className="btn-eye-file"
                      title={
                        isVideo(archivo.urlArchivo)
                          ? "Reproducir video"
                          : "Ver archivo"
                      }
                    >
                      {isVideo(archivo.urlArchivo) ? <FaPlay /> : <FaEye />}
                    </button>
                    <a
                      href={archivo.urlArchivo}
                      download

                      className="btn-download-file"
                    >
                      <FaDownload /> Descargar
                    </a>
                    {userLogueado.rol?.toLowerCase() !== "paciente" && (
                      <button
                        className="btn-delete-file"
                        onClick={() => eliminarArchivo(archivo._id, doc.nombreArchivo)}
                        disabled={loading}
                      >
                        {loading ? (
                          <LoaderIcon style={{ width: "15px", height: "15px" }} />
                        ) : (
                          <MdDeleteForever />
                        )}
                      </button>
                    )}

                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {videoPreview && (
        <VideoPreviewModal
          key={videoPreview._id || videoPreview.urlArchivo}
          video={videoPreview}
          pacienteId={pacienteId}
          onClose={() => setVideoPreview(null)}
        />
      )}
    </div>
  );
};

const VideoPreviewModal = ({ video, pacienteId, onClose }) => {
  const formato = obtenerExtensionArchivo(video?.urlArchivo).toUpperCase();
  const esAvi = formato === "AVI";
  const requiereConversion = esVideoNoPrevisualizable(video?.urlArchivo);
  const [previewUrl, setPreviewUrl] = useState(
    requiereConversion ? null : video?.urlArchivo || null
  );
  const [preparando, setPreparando] = useState(requiereConversion);
  const [error, setError] = useState(false);

  React.useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  React.useEffect(() => {
    let activo = true;

    if (!requiereConversion) {
      setPreviewUrl(video?.urlArchivo || null);
      setPreparando(false);
      setError(false);
      return () => {
        activo = false;
      };
    }

    if (!pacienteId || !video?._id) {
      setPreparando(false);
      setError(true);
      return () => {
        activo = false;
      };
    }

    setPreparando(true);
    setError(false);

    pacienteApi
      .prepararPreviewVideo(pacienteId, video._id)
      .then((data) => {
        if (!activo) return;
        if (data?.url) {
          setPreviewUrl(data.url);
        } else {
          setError(true);
        }
      })
      .catch((err) => {
        if (!activo) return;
        console.error("Error al preparar vista previa del video:", err);
        setError(true);
      })
      .finally(() => {
        if (activo) setPreparando(false);
      });

    return () => {
      activo = false;
    };
  }, [requiereConversion, pacienteId, video?._id, video?.urlArchivo]);

  if (!video) return null;

  return createPortal(
    <div className="ver-paciente-page video-preview-portal">
      <div className="video-preview-overlay" onClick={onClose}>
        <div
          className="video-preview-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa del video"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="video-preview-header">
            <div className="video-preview-title">
              <FaFileVideo />
              <div>
                <strong>{video.originalFilename || "Video"}</strong>
                <span>{video.folderName || "Carpeta del paciente"}</span>
              </div>
            </div>
            <button
              type="button"
              className="video-preview-close"
              onClick={onClose}
              aria-label="Cerrar vista previa"
            >
              <FaTimes />
            </button>
          </div>

          <div className="video-preview-body">
            {preparando ? (
              <div className="video-preview-loading">
                <span className="video-preview-spinner" />
                <strong>Preparando vista previa...</strong>
                <p>
                  Estamos convirtiendo el video {formato || "seleccionado"} para
                  que se pueda reproducir en el navegador. Puede tardar unos
                  segundos.
                </p>
              </div>
            ) : error ? (
              <div className="video-preview-error">
                <span className="video-preview-format-badge">
                  {formato || "VIDEO"}
                </span>
                <FaFileVideo />
                <strong>
                  {esAvi
                    ? "No se pudo preparar la vista previa del AVI"
                    : "Vista previa no disponible"}
                </strong>
                <p>
                  Descargá el video y abrilo con VLC, Windows Media Player u
                  otro reproductor compatible. También podés intentar abrir el
                  original.
                </p>
                <div className="video-preview-actions">
                  <a
                    href={video.urlArchivo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FaEye /> Abrir original
                  </a>
                  <a href={video.urlArchivo} download>
                    <FaDownload /> Descargar video
                  </a>
                </div>
              </div>
            ) : (
              <video
                key={previewUrl || video.urlArchivo}
                className="video-preview-player"
                src={previewUrl || video.urlArchivo}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onError={() => setError(true)}
              >
                Tu navegador no puede reproducir este video.
              </video>
            )}
          </div>

          <div className="video-preview-footer">
            <span>{video.folderName || "Archivo del paciente"}</span>
            <div className="video-preview-actions">
              <a
                href={video.urlArchivo}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaEye /> Abrir original
              </a>
              <a href={video.urlArchivo} download>
                <FaDownload /> Descargar
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

// Image Carousel Modal Component
const ImageCarouselModal = ({ images, currentIndex, setCurrentIndex, onClose }) => {
  // Helper para detectar videos
  const isVideo = (url) => {
    const lowerUrl = url.toLowerCase();
    return lowerUrl.includes(".mp4") || lowerUrl.includes(".mov") || lowerUrl.includes(".avi") || lowerUrl.includes(".webm") || lowerUrl.includes(".mkv");
  };
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const currentImage = images[currentIndex];
  const minSwipeDistance = 50;

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") goToPrevious();
    if (e.key === "ArrowRight") goToNext();
    if (e.key === "Escape") onClose();
  };

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe) goToNext();
    if (isRightSwipe) goToPrevious();
  };

  React.useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, []);

  const handleDownload = () => {
    // Open image in new tab - user can right-click > Save as...
    // For proper download from S3, a backend proxy endpoint is needed
    window.open(currentImage.urlArchivo, '_blank');
  };

  return createPortal(
    <div className="ver-paciente-page carousel-portal">
      <div className="carousel-modal-overlay" onClick={onClose}>
        <div
          className="carousel-modal-content"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Close Button */}
        <button className="carousel-close-btn" onClick={onClose}>
          <FaTimes />
        </button>

        {/* Open Image Button */}
        <button className="carousel-download-btn" onClick={handleDownload}>
          <FaEye />
          <span>Abrir imagen</span>
        </button>

        {/* Image Counter */}
        <div className="carousel-counter">
          {currentIndex + 1} / {images.length}
        </div>

        {/* Navigation Arrows */}
        <button className="carousel-nav-btn prev" onClick={goToPrevious}>
          <FaChevronLeft />
        </button>
        <button className="carousel-nav-btn next" onClick={goToNext}>
          <FaChevronRight />
        </button>

        {/* Main Image */}
        <div className="carousel-image-container">
          {isVideo(currentImage.urlArchivo) ? (
            <div className="carousel-video-description">
              <FaFileVideo size={60} />
              <p>Este archivo es un video (. {currentImage.urlArchivo.split('.').pop()})</p>
              <button className="btn-open-original" onClick={handleDownload}>
                <FaEye /> Ver video original
              </button>
            </div>
          ) : (
            <img
              src={currentImage.urlArchivo}
              alt={currentImage.originalFilename || "Imagen"}
              className="carousel-image"
              onError={(e) => {
                console.error("Error loading carousel image:", currentImage.urlArchivo);
                e.target.src = "https://placehold.co/800x600?text=Error+Cargando+Imagen";
              }}
            />
          )}
        </div>

        {/* Image Info */}
        <div className="carousel-image-info">
          <span className="carousel-folder-name">{currentImage.folderName}</span>
          <span className="carousel-file-name">{currentImage.originalFilename}</span>
        </div>

        {/* Dots Indicator */}
        <div className="carousel-dots">
          {images.map((_, index) => (
            <button
              key={index}
              className={`carousel-dot ${index === currentIndex ? "active" : ""}`}
              onClick={() => setCurrentIndex(index)}
            />
          ))}
        </div>
      </div>
    </div>
    </div>,
    document.body
  );
};
