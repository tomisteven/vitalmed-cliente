import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCalendarCheck,
  FaCheckCircle,
  FaClock,
  FaExclamationCircle,
  FaEye,
  FaEyeSlash,
  FaFileMedicalAlt,
  FaHome,
  FaInstagram,
  FaLock,
  FaShieldAlt,
  FaUser,
  FaUserMd,
  FaWhatsapp,
} from "react-icons/fa";
import "./Auth.css";
import SEO from "../../../Components/SEO";
import logo from "../../../assets/vitalmed/LogoJGIcon.png";
import { AuthAPI } from "../../../api/auth";
import ToastMessage from "../../../utils/ToastMessage";

const AuthController = new AuthAPI();

const WHATSAPP =
  "https://api.whatsapp.com/send?phone=584244664961&text=Hola%2C+soy+la+Asistente+de+la+Dra+Jeremmy+G+en+que+podemos+ayudarte";
const INSTAGRAM = "https://www.instagram.com/doctoraecos/";

export function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tipoAcceso, setTipoAcceso] = useState(
    searchParams.get("tipo") === "especialista" ? "especialista" : "paciente"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [rememberedUser] = useState(
    () => localStorage.getItem("rememberedUser") || ""
  );

  const esEspecialista = tipoAcceso === "especialista";

  const acceso = esEspecialista
    ? {
        pill: "Acceso interno",
        visualTitle: (
          <>
            El consultorio, <em>conectado</em>.
          </>
        ),
        visualText:
          "Ingresá al panel interno para gestionar la agenda, los pacientes y los informes del consultorio.",
        eyebrow: "Equipo del consultorio",
        title: "Acceso del equipo",
        description:
          "Para administración, doctores y secretarías. Gestioná la agenda y los informes del consultorio.",
        submit: "Ingresar al panel",
        portalBrand: "Panel interno",
        welcome: (
          <>
            Tu agenda y tus pacientes,
            <br />
            en un solo lugar.
          </>
        ),
      }
    : {
        pill: "Portal del paciente",
        visualTitle: (
          <>
            Tu salud, <em>clara</em> y cerca.
          </>
        ),
        visualText:
          "Accedé a tus turnos, informes y datos de tu cuenta en un solo lugar.",
        eyebrow: "Bienvenido de nuevo",
        title: "Ingresá a tu cuenta",
        description:
          "Gestioná tus turnos, informes y datos de forma simple y segura.",
        submit: "Ingresar a mi portal",
        portalBrand: "Portal del paciente",
        welcome: (
          <>
            Todo lo que necesitás,
            <br />
            en un solo lugar.
          </>
        ),
      };

  const portalItems = esEspecialista
    ? [
        {
          icon: <FaCalendarCheck />,
          titulo: "Agenda del día",
          detalle: "Turnos y visitas",
          badge: "En curso",
        },
        {
          icon: <FaFileMedicalAlt />,
          titulo: "Pacientes e informes",
          detalle: "Gestión interna",
          badge: "Al día",
        },
        {
          icon: <FaShieldAlt />,
          titulo: "Acceso seguro",
          detalle: "Solo personal autorizado",
          badge: "Verificado",
          ok: true,
        },
      ]
    : [
        {
          icon: <FaCalendarCheck />,
          titulo: "Próximo turno",
          detalle: "Ecografía abdominal",
          badge: "Mañana · 09:00",
        },
        {
          icon: <FaFileMedicalAlt />,
          titulo: "Informes",
          detalle: "Resultados digitales",
          badge: "2 disponibles",
        },
        {
          icon: <FaShieldAlt />,
          titulo: "Datos protegidos",
          detalle: "Acceso seguro",
          badge: "Verificado",
          ok: true,
        },
      ];

  const showToast = (message, type) => {
    setToast({ message, type });
  };

  const cambiarTipoAcceso = (tipo) => {
    setTipoAcceso(tipo);
    setFormError("");
    setShowPassword(false);
  };

  const formik = useFormik({
    initialValues: {
      usuario: rememberedUser,
      password: "",
      remember: Boolean(rememberedUser),
    },
    validationSchema: Yup.object({
      usuario: Yup.string()
        .min(3, "El usuario debe tener al menos 3 caracteres")
        .required("El campo usuario es requerido"),
      password: Yup.string()
        .min(4, "La contraseña debe tener al menos 4 caracteres")
        .required("El campo contraseña es requerido"),
    }),
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values, { setSubmitting }) => {
      setFormError("");
      setIsLoading(true);

      try {
        const res = await AuthController.loginForm({
          usuario: values.usuario,
          password: values.password,
        });

        if (!res.ok) {
          setFormError(res.message || "Usuario o contraseña incorrectos");
          setIsLoading(false);
          return;
        }

        const { usuario, rol } = res;
        const rolNormalizado = String(rol || "").toLowerCase();

        if (tipoAcceso === "paciente" && rolNormalizado !== "paciente") {
          setFormError(
            "Este acceso es para pacientes. Usá la pestaña Especialistas."
          );
          setIsLoading(false);
          return;
        }

        if (tipoAcceso === "especialista" && rolNormalizado === "paciente") {
          setFormError(
            "Este acceso es para el equipo interno. Usá la pestaña Pacientes."
          );
          setIsLoading(false);
          return;
        }

        const user = { usuario, rol };

        localStorage.setItem("userLog", JSON.stringify(user));

        if (values.remember) {
          localStorage.setItem("rememberedUser", values.usuario);
        } else {
          localStorage.removeItem("rememberedUser");
        }

        showToast("¡Inicio de sesión exitoso!", "success");

        setTimeout(() => {
          if (rol === "paciente" && usuario?._id) {
            navigate(`/admin/pacientes/${usuario._id}`, { replace: true });
          } else {
            navigate("/admin/pacientes", { replace: true });
          }
          window.location.reload();
        }, 1000);
      } catch (err) {
        console.error("Error en login:", err);
        setFormError(
          "Ocurrió un error inesperado. Por favor, intentá nuevamente."
        );
        setIsLoading(false);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const errorUsuario =
    (formik.touched.usuario || formik.submitCount > 0) &&
    formik.errors.usuario;
  const errorPassword =
    (formik.touched.password || formik.submitCount > 0) &&
    formik.errors.password;

  const limpiarErrorGeneral = () => {
    if (formError) setFormError("");
  };

  return (
    <div className="auth-container">
      <SEO
        title="Ingresar"
        description="Accedé a tu cuenta de DoctoraEcos para gestionar turnos, informes y datos personales."
        canonical="https://doctoraecos.com/#/admin/auth"
      />

      <div className="auth-shell">
        <aside
          className={`auth-visual ${
            esEspecialista ? "is-especialista" : "is-paciente"
          }`}
        >
          <div className="auth-visual-top">
            <button
              type="button"
              className="auth-brand"
              onClick={() => navigate("/")}
            >
              <img src={logo} alt="DoctoraEcos" className="auth-brand-logo" />
              <span className="auth-brand-text">
                <strong>DoctoraEcos</strong>
                <small>Ultrasonografía diagnóstica</small>
              </span>
            </button>
            <span className="auth-pill">
              <span className="auth-pill-dot" /> {acceso.pill}
            </span>
          </div>

          <div className="auth-visual-copy">
            <h1>{acceso.visualTitle}</h1>
            <p>{acceso.visualText}</p>
          </div>

          <div className="auth-visual-art">
            <span className="auth-art-ring" />
            <span className="auth-art-glow" />

            <div className="auth-portal-card">
              <div className="auth-portal-top">
                <div className="auth-portal-brand">
                  <img src={logo} alt="" />
                  <span>
                    <strong>{acceso.portalBrand}</strong>
                    <small>DoctoraEcos</small>
                  </span>
                </div>
                <span className="auth-portal-status">
                  <span className="auth-portal-dot" /> En línea
                </span>
              </div>

              <div className="auth-portal-welcome">
                <span>
                  {esEspecialista ? "Gestión del consultorio" : "Tu espacio de salud"}
                </span>
                <strong>{acceso.welcome}</strong>
              </div>

              <div className="auth-portal-list">
                {portalItems.map((item) => (
                  <div className="auth-portal-item" key={item.titulo}>
                    <span className="auth-portal-icon">{item.icon}</span>
                    <div className="auth-portal-info">
                      <strong>{item.titulo}</strong>
                      <small>{item.detalle}</small>
                    </div>
                    <span
                      className={`auth-portal-badge ${
                        item.ok ? "auth-portal-badge--ok" : ""
                      }`}
                    >
                      {item.ok && <FaCheckCircle />} {item.badge}
                    </span>
                  </div>
                ))}
              </div>

              <div className="auth-portal-foot">
                <span>
                  <FaClock /> Actualizado hoy
                </span>
                <span>Dra. Jeremmy Gutierrez</span>
              </div>
            </div>
          </div>

          <div className="auth-visual-foot">
            <div>
              <strong>+18</strong>
              <span>años de experiencia</span>
            </div>
            <div>
              <strong>100%</strong>
              <span>diagnóstico por imagen</span>
            </div>
            <div>
              <strong>Centro Policlínico</strong>
              <span>Torre C · Consultorio 102</span>
            </div>
          </div>
        </aside>

        <main className="auth-panel">
          <div className="auth-panel-top">
            <button
              type="button"
              className="auth-back"
              onClick={() => navigate("/")}
            >
              <FaArrowLeft /> Volver al inicio
            </button>
            <span className="auth-secure">
              <FaShieldAlt /> Acceso seguro
            </span>
          </div>

          <div
            className={`auth-form-wrap ${
              esEspecialista ? "is-especialista" : "is-paciente"
            }`}
          >
            <button
              type="button"
              className="auth-mobile-brand"
              onClick={() => navigate("/")}
            >
              <img src={logo} alt="DoctoraEcos" />
              <span>
                <strong>DoctoraEcos</strong>
                <small>Portal médico</small>
              </span>
            </button>

            <div
              className="auth-access-tabs"
              role="tablist"
              aria-label="Tipo de acceso"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!esEspecialista}
                className={`auth-access-tab is-paciente ${
                  !esEspecialista ? "active" : ""
                }`}
                onClick={() => cambiarTipoAcceso("paciente")}
              >
                <span className="auth-access-tab-icon">
                  <FaUser />
                </span>
                <span className="auth-access-tab-copy">
                  <strong>Pacientes</strong>
                  <small>Turnos e informes</small>
                </span>
                {!esEspecialista && (
                  <FaCheckCircle className="auth-access-tab-check" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={esEspecialista}
                className={`auth-access-tab is-especialista ${
                  esEspecialista ? "active" : ""
                }`}
                onClick={() => cambiarTipoAcceso("especialista")}
              >
                <span className="auth-access-tab-icon">
                  <FaUserMd />
                </span>
                <span className="auth-access-tab-copy">
                  <strong>Especialistas</strong>
                  <small>Equipo interno</small>
                </span>
                {esEspecialista && (
                  <FaCheckCircle className="auth-access-tab-check" />
                )}
              </button>
            </div>

            <div
              className={`auth-mode-banner ${
                esEspecialista ? "is-especialista" : "is-paciente"
              }`}
              role="status"
              aria-live="polite"
            >
              <span className="auth-mode-banner-icon">
                {esEspecialista ? <FaUserMd /> : <FaUser />}
              </span>
              <div className="auth-mode-banner-copy">
                <strong>
                  {esEspecialista
                    ? "Estás en el acceso de especialistas"
                    : "Estás en el portal de pacientes"}
                </strong>
                <span>
                  {esEspecialista
                    ? "Administración, doctores y secretarías del consultorio."
                    : "Ingresá con el usuario de tu cuenta de paciente."}
                </span>
              </div>
              <span className="auth-mode-banner-tag">
                {esEspecialista ? "Interno" : "Paciente"}
              </span>
            </div>

            <header className="auth-header">
              <span className="auth-eyebrow">{acceso.eyebrow}</span>
              <h2>{acceso.title}</h2>
              <p>{acceso.description}</p>
            </header>

            <form className="auth-form" onSubmit={formik.handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="usuario">Usuario</label>
                <div
                  className={`auth-input ${
                    errorUsuario ? "auth-input--error" : ""
                  }`}
                >
                  <FaUser className="auth-input-icon" />
                  <input
                    id="usuario"
                    type="text"
                    placeholder="Tu usuario"
                    autoComplete="username"
                    autoFocus
                    {...formik.getFieldProps("usuario")}
                    onChange={(event) => {
                      formik.handleChange(event);
                      limpiarErrorGeneral();
                    }}
                    className="auth-input-field"
                    aria-invalid={Boolean(errorUsuario)}
                  />
                </div>
                {errorUsuario && (
                  <small className="auth-field-error">{errorUsuario}</small>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="password">Contraseña</label>
                <div
                  className={`auth-input ${
                    errorPassword ? "auth-input--error" : ""
                  }`}
                >
                  <FaLock className="auth-input-icon" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Tu contraseña"
                    autoComplete="current-password"
                    {...formik.getFieldProps("password")}
                    onChange={(event) => {
                      formik.handleChange(event);
                      limpiarErrorGeneral();
                    }}
                    className="auth-input-field"
                    aria-invalid={Boolean(errorPassword)}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errorPassword && (
                  <small className="auth-field-error">{errorPassword}</small>
                )}
              </div>

              <div className="auth-options">
                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    name="remember"
                    checked={formik.values.remember}
                    onChange={formik.handleChange}
                  />
                  <span>Recordar usuario</span>
                </label>
                <a
                  className="auth-help"
                  href={WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ¿Necesitás ayuda?
                </a>
              </div>

              {formError && (
                <div className="auth-alert" role="alert">
                  <FaExclamationCircle />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className={`auth-submit ${
                  esEspecialista ? "is-especialista" : "is-paciente"
                }`}
                disabled={formik.isSubmitting || isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="auth-spinner" />
                    <span>Ingresando...</span>
                  </>
                ) : (
                  <>
                    <span>{acceso.submit}</span>
                    <FaArrowRight />
                  </>
                )}
              </button>
            </form>

            <div className="auth-divider">
              <span>o</span>
            </div>

            <div className="auth-secondary">
              <button
                type="button"
                className="auth-secondary-btn"
                onClick={() => navigate("/reservar-sin-registro")}
              >
                <FaCalendarCheck /> Agendar una cita
              </button>
              <button
                type="button"
                className="auth-secondary-btn"
                onClick={() => navigate("/")}
              >
                <FaHome /> Ir al inicio
              </button>
            </div>

            <div className="auth-social">
              <span>¿Dudas? Escribinos</span>
              <div className="auth-social-links">
                <a
                  href={WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaWhatsapp /> WhatsApp
                </a>
                <a
                  href={INSTAGRAM}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaInstagram /> Instagram
                </a>
              </div>
            </div>

            <p className="auth-legal">
              © {new Date().getFullYear()} DoctoraEcos · Dra. Jeremmy Gutierrez
            </p>
          </div>
        </main>
      </div>

      {toast && (
        <ToastMessage
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
