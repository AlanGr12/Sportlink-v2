import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../axiosConfig.js";
import ModalConfirmarEliminar from "../components/ModalConfirmarEliminar.jsx";
import { IconoUbicacion } from "../iconos/IconoUbicacion.jsx";
import { IconoEmpleos } from "../iconos/IconoEmpleos.jsx";
import { IconoFecha } from "../iconos/IconoFecha.jsx";
import ModalConfirmacionInscripcion from '../components/ModalConfirmacionInscripcion.jsx';
import "./empleos.css";
import "../pruebas/pruebas.css";
import { formatearFechaLocal } from '../utils/dateUtils.js';

// ── Íconos inline (SVG) ──────────────────────────────────────
const IconoReloj = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const IconoDeporte = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="m4.93 4.93 4.24 4.24" />
    <path d="m14.83 9.17 4.24-4.24" />
    <path d="m14.83 14.83 4.24 4.24" />
    <path d="m9.17 14.83-4.24 4.24" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

const IconoEstrellas = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

const IconoGuardar = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
  </svg>
);

const IconoOjo = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

// ── Formato de fecha ─────────────────────────────────────────
const formatearFecha = (fechaStr) => {
  try {
    return formatearFechaLocal(fechaStr, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }) || 'Fecha no disponible';
  } catch {
    return "Fecha no disponible";
  }
};

// Ícono de estrella (preselección)
const IconoEstrella = ({ size = 14, llena = false }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill={llena ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const estiloAccionPostulante = (activo = false, peligro = false) => ({
  display: "inline-flex", alignItems: "center", gap: "5px",
  padding: "6px 10px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.4px",
  borderRadius: "6px", cursor: "pointer", whiteSpace: "nowrap",
  background: activo ? "rgba(250,204,21,0.12)" : "transparent",
  color: peligro ? "#ef4444" : activo ? "#facc15" : "#d4d4d8",
  border: `1px solid ${peligro ? "rgba(239,68,68,0.45)" : activo ? "rgba(250,204,21,0.5)" : "rgba(255,255,255,0.12)"}`,
});

function DetalleEmpleo({ empleo, usuario, yaPostulado, onPostulacionExitosa, onEditar, onEliminado }) {
  const navigate = useNavigate();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [archivoPDF, setArchivoPDF] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(null);
  const [toastMensaje, setToastMensaje] = useState(null);
  const [exito, setExito] = useState(false);

  // Estados para entrenadores inscritos
  const [postulantes, setPostulantes] = useState([]);
  const [postulantesLoading, setPostulantesLoading] = useState(false);
  const [postulantesError, setPostulantesError] = useState("");

  // ── Gestión de postulantes y de la vacante (solo club) ─────
  const [postulanteADescartar, setPostulanteADescartar] = useState(null);
  const [descartando, setDescartando] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  const [confirmandoVacante, setConfirmandoVacante] = useState(false);
  const [eliminandoVacante, setEliminandoVacante] = useState(false);
  const [errorVacante, setErrorVacante] = useState("");

  const esEntrenador = usuario?.tipousuario === "entrenador";
  const idEntrenadorSesion = usuario?.identrenador || usuario?.idEntrenador;

  // Obtener postulantes si el usuario es club
  useEffect(() => {
    if (usuario?.tipousuario !== "club" || !empleo?.idempleo) {
      setPostulantes([]);
      setPostulantesError("");
      setPostulantesLoading(false);
      return;
    }

    let montado = true;
    const fetchPostulantes = async () => {
      setPostulantesLoading(true);
      setPostulantesError("");
      try {
        const res = await api.get("/api/inscripcionesempleo", {
          params: { idempleo: empleo.idempleo }
        });
        if (!montado) return;
        // Filtrar postulaciones activas (estado === true)
        const activas = Array.isArray(res.data)
          ? res.data.filter(p => p.estado === true)
          : [];
        setPostulantes(activas);
      } catch (err) {
        console.error("[DetalleEmpleo] Error al buscar postulantes:", err);
        if (montado) setPostulantesError("No se pudieron cargar los postulantes.");
      } finally {
        if (montado) setPostulantesLoading(false);
      }
    };

    fetchPostulantes();

    return () => {
      montado = false;
    };
  }, [empleo?.idempleo, usuario]);

  const alternarPreseleccion = async (postulado) => {
    setErrorAccion("");
    try {
      const { data } = await api.put(`/api/inscripcionesempleo/${postulado.idinsripcion}/preseleccionar`, {
        preseleccionado: !postulado.preseleccionado,
      });
      setPostulantes((prev) => prev.map((p) =>
        p.idinsripcion === postulado.idinsripcion ? { ...p, preseleccionado: data.preseleccionado === true } : p
      ));
    } catch (err) {
      setErrorAccion(err.response?.data?.error || "No se pudo actualizar la preselección.");
    }
  };

  const contactarPostulante = async (entrenador) => {
    setErrorAccion("");
    if (!entrenador?.idusuario) {
      setErrorAccion("No se pudo identificar al usuario del postulante.");
      return;
    }
    try {
      const { data } = await api.post("/api/conversaciones/privada", { idusuarioReceptor: entrenador.idusuario });
      navigate("/mensajes", { state: { conversacionInicial: data } });
    } catch (err) {
      setErrorAccion(err.response?.data?.detail || err.response?.data?.error || "No se pudo abrir la conversación.");
    }
  };

  const confirmarDescarte = async () => {
    if (!postulanteADescartar) return;
    setDescartando(true);
    try {
      await api.put(`/api/inscripcionesempleo/${postulanteADescartar.idinsripcion}/estado`, { estado: false });
      setPostulantes((prev) => prev.filter((p) => p.idinsripcion !== postulanteADescartar.idinsripcion));
      setPostulanteADescartar(null);
    } catch (err) {
      setErrorAccion(err.response?.data?.error || "No se pudo descartar al postulante.");
      setPostulanteADescartar(null);
    } finally {
      setDescartando(false);
    }
  };

  const confirmarEliminarVacante = async () => {
    setEliminandoVacante(true);
    setErrorVacante("");
    try {
      await api.delete(`/api/empleo/${empleo.idempleo}`);
      setConfirmandoVacante(false);
      if (onEliminado) onEliminado(empleo.idempleo);
    } catch (err) {
      setErrorVacante(err.response?.data?.error || "No se pudo eliminar la vacante.");
    } finally {
      setEliminandoVacante(false);
    }
  };

  const handlePostularseSubmit = async (e) => {
    e.preventDefault();
    if (!archivoPDF) {
      setErrorCarga("Por favor, selecciona o arrastra tu currículum en formato PDF.");
      return;
    }

    if (!idEntrenadorSesion) {
      setErrorCarga("No se pudo identificar tu perfil de entrenador. Intenta iniciar sesión de nuevo.");
      return;
    }

    setEnviando(true);
    setErrorCarga(null);

    const formData = new FormData();
    formData.append("identrenador", idEntrenadorSesion);
    formData.append("idempleo", empleo.idempleo);
    formData.append("cv", archivoPDF);

    try {
      const response = await api.post("/api/inscripcionesempleo/postularse", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      // Notificar al componente padre para que actualice la lista de postulaciones localmente
      if (onPostulacionExitosa) {
        onPostulacionExitosa(response.data);
      }

      setToastMensaje("¡Te has postulado con éxito!");
      setExito(true);
      setArchivoPDF(null);
      
      // Limpiar toast después de 4 segundos
      setTimeout(() => {
        setToastMensaje(null);
      }, 4000);

    } catch (err) {
      console.error("[Postularse] Error:", err);
      setErrorCarga(err.response?.data?.error || "Ocurrió un error al enviar tu postulación. Intentalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  // ── Estado vacío ─────────────────────────────────────────
  if (!empleo) {
    return (
      <div className="empleos-detalle-vacio">
        <div className="empleos-detalle-vacio-icono">
          <IconoEmpleos size={32} />
        </div>
        <h3>Selecciona un empleo</h3>
        <p>Hacé clic en un empleo de la lista para ver todos los detalles aquí.</p>
      </div>
    );
  }

  // ── Parsear habilidades (string separado por comas) ───────
  const habilidades = empleo.habilidadesreq
    ? empleo.habilidadesreq
        .split(",")
        .map((h) => h.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="detalle-empleo" key={empleo.idempleo}>
      {/* ── HEADER: logo + nombre + club ──────────────────── */}
      <div className="detalle-empleo-header">
        {empleo.club?.fotoperfil ? (
          <img
            src={empleo.club.fotoperfil}
            alt={empleo.club?.nombre || "Club"}
            className="detalle-empleo-logo"
          />
        ) : (
          <div className="detalle-empleo-logo-fallback">
            {(empleo.club?.nombre || "C").charAt(0).toUpperCase()}
          </div>
        )}
        <div className="detalle-empleo-header-info">
          <h2 className="detalle-empleo-nombre">{empleo.nombre || "Sin título"}</h2>
          <p className="detalle-empleo-club">{empleo.club?.nombre || "Club desconocido"}</p>
        </div>
      </div>

      {/* ── BADGES ─────────────────────────────────────────── */}
      <div className="detalle-empleo-badges">
        {/* Jornada (horas requeridas) */}
        {empleo.horasreq != null && (
          <div className="detalle-empleo-badge">
            <IconoReloj size={16} />
            <div>
              <span className="detalle-empleo-badge-label">Jornada</span>
              <span className="detalle-empleo-badge-valor">{empleo.horasreq} hs/semana</span>
            </div>
          </div>
        )}

        {/* Ubicación */}
        {empleo.club?.ubicacion && (
          <div className="detalle-empleo-badge">
            <IconoUbicacion size={16} />
            <div>
              <span className="detalle-empleo-badge-label">Ubicación</span>
              <span className="detalle-empleo-badge-valor">{empleo.club.ubicacion}</span>
            </div>
          </div>
        )}

        {/* Deporte */}
        {empleo.deporte?.deporte && (
          <div className="detalle-empleo-badge">
            <IconoDeporte size={16} />
            <div>
              <span className="detalle-empleo-badge-label">Deporte</span>
              <span className="detalle-empleo-badge-valor">{empleo.deporte.deporte}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── FECHA DE PUBLICACIÓN ───────────────────────────── */}
      {empleo.fechapublicacion && (
        <div className="detalle-empleo-fecha">
          <IconoFecha size={14} />
          Publicado el {formatearFecha(empleo.fechapublicacion)}
        </div>
      )}

      {/* ── ACERCA DEL EMPLEO ──────────────────────────────── */}
      {empleo.acercaempleo && (
        <div className="detalle-empleo-seccion">
          <h3 className="detalle-empleo-seccion-titulo">
            <IconoEmpleos size={16} />
            Acerca del empleo
          </h3>
          <p className="detalle-empleo-descripcion">{empleo.acercaempleo}</p>
        </div>
      )}

      {/* ── HABILIDADES REQUERIDAS ─────────────────────────── */}
      {habilidades.length > 0 && (
        <div className="detalle-empleo-seccion">
          <h3 className="detalle-empleo-seccion-titulo">
            <IconoEstrellas size={16} />
            Habilidades requeridas
          </h3>
          <div className="detalle-empleo-habilidades">
            {habilidades.map((hab, idx) => (
              <span key={idx} className="detalle-empleo-chip">
                {hab}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── SECCIÓN DE POSTULANTES (solo visible para clubes) ── */}
      {usuario?.tipousuario === "club" && (
        <div className="detalle-empleo-seccion">
          <h3 className="detalle-empleo-seccion-titulo">
            <IconoEmpleos size={16} />
            Postulantes Inscriptos ({postulantes.length})
          </h3>
          {postulantesLoading ? (
            <div className="postulantes-loading">Cargando postulantes...</div>
          ) : postulantesError ? (
            <div className="form-error-banner">{postulantesError}</div>
          ) : postulantes.length === 0 ? (
            <div className="postulantes-vacio text-zinc-400 text-xs italic">Aún no hay entrenadores postulados.</div>
          ) : (
            <div className="postulantes-lista mt-3">
              {[...postulantes].sort((a, b) => Number(!!b.preseleccionado) - Number(!!a.preseleccionado)).map((postulado, index) => {
                const entrenador = postulado.entrenador || postulado.entrenadores || postulado;
                const nombreCompleto = (entrenador?.nombre && entrenador?.apellido)
                  ? `${entrenador.nombre} ${entrenador.apellido}`
                  : (entrenador?.nombre || entrenador?.apellido || "Entrenador");

                const deportes = Array.isArray(entrenador?.entrenadoresxdeportes)
                  ? entrenador.entrenadoresxdeportes.map(d => d.deportes?.deporte || d.deporte).filter(Boolean).join(', ')
                  : (entrenador?.deporte || "No especificado");

                const cvUrl = entrenador?.cv || postulado?.cv;

                return (
                  <div key={postulado.idinsripcion || entrenador?.identrenador || index} className="postulante-card mb-2" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px', backgroundColor: '#1a1d1e', border: postulado.preseleccionado ? '1px solid rgba(250,204,21,0.55)' : '1px solid var(--border-light)', borderRadius: '6px', padding: '12px' }}>
                    {entrenador?.fotoperfil ? (
                      <img src={entrenador.fotoperfil} alt={nombreCompleto} className="postulante-foto" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--primary)', flexShrink: 0 }} />
                    ) : (
                      <div className="postulante-foto-fallback" style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--bg-card)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyCenter: 'center', fontWeight: 700, fontSize: '18px', border: '1.5px solid var(--border-light)', flexShrink: 0, justifyContent: 'center' }}>
                        {nombreCompleto.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="postulante-info" style={{ flexGrow: 1, minWidth: 0 }}>
                      <h4 className="postulante-nombre" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-white)', margin: '0 0 6px 0' }}>
                        {nombreCompleto}
                        {postulado.preseleccionado && (
                          <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 700, color: '#facc15', border: '1px solid rgba(250,204,21,0.5)', borderRadius: 4, padding: '1px 6px', verticalAlign: 'middle' }}>PRESELECCIONADO</span>
                        )}
                      </h4>
                      <div className="postulante-detalles" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px' }}>
                        <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}><span style={{ fontWeight: 600, color: 'var(--text-white)' }}>🏅 Deportes:</span> {deportes}</p>
                        <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-white)' }}>📄 CV:</span>{" "}
                          {cvUrl ? (
                            <a href={cvUrl} target="_blank" rel="noopener noreferrer" className="text-[#00f3ff] hover:underline font-semibold" style={{ color: '#00f3ff', fontWeight: 600 }}>
                              Ver PDF
                            </a>
                          ) : (
                            "No adjuntado"
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="postulante-acciones" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' }}>
                      <button type="button" style={estiloAccionPostulante(!!postulado.preseleccionado)} onClick={() => alternarPreseleccion(postulado)}>
                        <IconoEstrella llena={!!postulado.preseleccionado} /> {postulado.preseleccionado ? "QUITAR PRESELECCIÓN" : "PRESELECCIONAR"}
                      </button>
                      <button type="button" style={estiloAccionPostulante()} onClick={() => contactarPostulante(entrenador)}>
                        ✉ MENSAJE
                      </button>
                      <button type="button" style={estiloAccionPostulante()} disabled={!entrenador?.idusuario} onClick={() => navigate(`/perfil/${entrenador.idusuario}`)}>
                        👤 VER PERFIL
                      </button>
                      <button type="button" style={{ ...estiloAccionPostulante(false, true), marginLeft: 'auto' }} onClick={() => setPostulanteADescartar(postulado)}>
                        ✕ DESCARTAR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {errorAccion && <div className="form-error-banner mt-2">{errorAccion}</div>}
        </div>
      )}

      <ModalConfirmarEliminar
        abierto={!!postulanteADescartar}
        titulo="¿Descartar postulante?"
        mensaje="El postulante dejará de aparecer en esta vacante. Esta acción no se puede deshacer."
        textoConfirmar="DESCARTAR"
        eliminando={descartando}
        onConfirmar={confirmarDescarte}
        onCerrar={() => setPostulanteADescartar(null)}
      />

      <ModalConfirmarEliminar
        abierto={confirmandoVacante}
        titulo="¿Eliminar vacante?"
        mensaje={<>Se eliminará <strong style={{ color: '#fff' }}>"{empleo.nombre}"</strong> junto con todas sus postulaciones y el chat grupal asociado. Esta acción no se puede deshacer.</>}
        eliminando={eliminandoVacante}
        error={errorVacante}
        onConfirmar={confirmarEliminarVacante}
        onCerrar={() => setConfirmandoVacante(false)}
      />

      {/* ── FOOTER CON BOTONES ─────────────────────────────── */}
      <div className="detalle-empleo-footer">
        {usuario?.tipousuario === "club" ? (
          <>
            <button className="btn-empleo" type="button" onClick={() => onEditar && onEditar(empleo)}>
              ✏️ MODIFICAR VACANTE
            </button>
            <button 
              className="btn-empleo" 
              type="button" 
              title="Crear una nueva búsqueda a partir de esta vacante"
              onClick={() => {
                if (onEditar) {
                  const copia = { ...empleo };
                  delete copia.idempleo;
                  delete copia.id;
                  onEditar(copia);
                }
              }}
            >
              📑 DUPLICAR VACANTE
            </button>
            <button
              className="btn-empleo"
              type="button"
              style={{ color: "#ef4444", borderColor: "rgba(239,68,68,0.45)" }}
              onClick={() => { setErrorVacante(""); setConfirmandoVacante(true); }}
            >
              🗑️ ELIMINAR VACANTE
            </button>
          </>
        ) : (
          <>
            <button className="btn-empleo" type="button">
              <IconoGuardar size={14} />
              {" "}GUARDAR
            </button>
            <button className="btn-empleo" type="button">
              <IconoOjo size={14} />
              {" "}VER CLUB
            </button>
          </>
        )}
        {usuario?.tipousuario === "club" ? null : yaPostulado ? (
          <button className="btn-empleo btn-empleo-postularse opacity-50 cursor-not-allowed" type="button" disabled>
            YA POSTULADO
          </button>
        ) : !esEntrenador ? (
          <button className="btn-empleo btn-empleo-postularse opacity-50 cursor-not-allowed" type="button" disabled title="Solo los entrenadores pueden postularse">
            POSTULARSE
          </button>
        ) : (
          <button 
            className="btn-empleo btn-empleo-postularse" 
            type="button"
            onClick={() => {
              setModalAbierto(true);
              setArchivoPDF(null);
              setErrorCarga(null);
              setExito(false);
            }}
          >
            POSTULARSE
          </button>
        )}
      </div>

      {/* ── TOAST NOTIFICACIÓN DE ÉXITO ─────────────────────── */}
      {toastMensaje && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#10b981] text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2 border border-[#34d399] transition-all duration-300">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"></path>
          </svg>
          <span className="font-semibold text-sm">{toastMensaje}</span>
        </div>
      )}

      {exito && (
        <ModalConfirmacionInscripcion 
          tipoEvento="empleo" 
          nombreEvento={empleo.nombre} 
          onCerrar={() => {
            setExito(false);
            setModalAbierto(false);
          }} 
        />
      )}

      {/* ── POP-UP MODAL DE POSTULACIÓN ─────────────────────── */}
      {modalAbierto && !exito && (
        <div className="modal-prueba-overlay" onClick={() => { setModalAbierto(false); setExito(false); }}>
          <div className="modal-prueba-contenedor" onClick={(e) => e.stopPropagation()}>
            
            {/* Header del modal */}
            <div className="modal-prueba-header">
              <h3 className="modal-prueba-titulo">
                {empleo.club?.nombre ? empleo.club.nombre.toUpperCase() : "DETALLE DE EMPLEO"}
              </h3>
              <button 
                className="modal-prueba-cerrar" 
                onClick={() => { setModalAbierto(false); setExito(false); }}
                disabled={enviando}
              >
                ×
              </button>
            </div>

            {/* Cuerpo del modal */}
            <div className="modal-prueba-cuerpo">
                <>
                  {/* Fachada o Logo del Club */}
                  {empleo.club?.fotoperfil ? (
                    <img
                      src={empleo.club.fotoperfil}
                      alt={empleo.club?.nombre || "Club"}
                      className="modal-prueba-banner"
                      style={{ objectFit: "contain", backgroundColor: "#161819" }}
                    />
                  ) : (
                    <div className="modal-prueba-banner-fallback">
                      Sin logo disponible
                    </div>
                  )}

                  {/* Título de la vacante */}
                  <h2 className="modal-prueba-club">
                    {empleo.nombre || "Vacante sin título"}
                  </h2>
                  <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider" style={{ marginTop: "-12px" }}>
                    {empleo.club?.nombre || "Club Desconocido"}
                  </p>

                  {/* Grilla de especificaciones del empleo */}
                  <div className="modal-prueba-specs">
                    <div className="modal-prueba-spec-item">
                      <span className="modal-prueba-spec-label">
                        <IconoDeporte size={16} color="currentColor" />
                        Deporte
                      </span>
                      <span className="modal-prueba-spec-valor">
                        {empleo.deporte?.deporte || "No especificado"}
                      </span>
                    </div>

                    <div className="modal-prueba-spec-item">
                      <span className="modal-prueba-spec-label">
                        <IconoReloj size={16} color="currentColor" />
                        Jornada
                      </span>
                      <span className="modal-prueba-spec-valor">
                        {empleo.horasreq != null ? `${empleo.horasreq} hs/semana` : "No especificada"}
                      </span>
                    </div>

                    <div className="modal-prueba-spec-item">
                      <span className="modal-prueba-spec-label">
                        <IconoUbicacion size={16} color="currentColor" />
                        Ubicación
                      </span>
                      <span className="modal-prueba-spec-valor">
                        {empleo.club?.ubicacion || "No especificada"}
                      </span>
                    </div>

                    <div className="modal-prueba-spec-item">
                      <span className="modal-prueba-spec-label">
                        <IconoEstrellas size={16} color="currentColor" />
                        Habilidades
                      </span>
                      <span className="modal-prueba-spec-valor truncate" title={empleo.habilidadesreq || ""}>
                        {empleo.habilidadesreq || "No especificadas"}
                      </span>
                    </div>
                  </div>

                  {/* Sección de Descripción */}
                  {empleo.acercaempleo && (
                    <>
                      <p className="modal-prueba-descripcion-titulo">Acerca del empleo</p>
                      <p className="modal-prueba-descripcion-texto">
                        {empleo.acercaempleo}
                      </p>
                    </>
                  )}

                  {/* Sección de Carga de CV */}
                  <form onSubmit={handlePostularseSubmit}>
                    <p className="modal-prueba-descripcion-titulo">Adjuntar currículum (PDF)</p>
                    
                    {/* Zona de arrastre compacta */}
                    <div 
                      className={`border border-dashed rounded-lg p-5 flex flex-col items-center justify-center cursor-pointer transition-colors duration-200 mt-2 ${
                        arrastrando 
                          ? "border-[#00f3ff] bg-[#00f3ff]/5" 
                          : "border-zinc-700 bg-[#161819] hover:border-zinc-500"
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setArrastrando(true);
                      }}
                      onDragLeave={() => setArrastrando(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setArrastrando(false);
                        const file = e.dataTransfer.files[0];
                        if (file) {
                          if (file.type === "application/pdf") {
                            setArchivoPDF(file);
                            setErrorCarga(null);
                          } else {
                            setErrorCarga("Solo se permiten archivos PDF (.pdf)");
                          }
                        }
                      }}
                      onClick={() => document.getElementById("modal-input-cv").click()}
                    >
                      <input 
                        type="file" 
                        id="modal-input-cv" 
                        accept=".pdf" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            if (file.type === "application/pdf") {
                              setArchivoPDF(file);
                              setErrorCarga(null);
                            } else {
                              setErrorCarga("Solo se permiten archivos PDF (.pdf)");
                            }
                          }
                        }}
                      />

                      {/* Icono de nube reducido en escala para integrarse armoniosamente */}
                      <svg className="w-7 h-7 text-zinc-500 mb-1" style={{ width: '28px', height: '28px', flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"></path>
                      </svg>

                      <p className="text-xs text-zinc-300 text-center font-medium">
                        {archivoPDF ? "CV Seleccionado" : "Hacé clic o arrastrá tu CV (PDF) acá"}
                      </p>
                      
                      {archivoPDF && (
                        <div className="mt-2 text-xs text-[#00f3ff] font-semibold truncate max-w-[280px] bg-[#00f3ff]/10 border border-[#00f3ff]/30 px-2.5 py-1 rounded">
                          {archivoPDF.name}
                        </div>
                      )}
                    </div>

                    {/* Mensaje de Error dentro del Modal */}
                    {errorCarga && (
                      <div className="form-error-banner mt-3">
                        {errorCarga}
                      </div>
                    )}

                    {/* Botones de acción inferiores */}
                    <div className="modal-prueba-acciones mt-4">
                      <button 
                        type="button" 
                        className="btn-cancelar" 
                        onClick={() => { setModalAbierto(false); setExito(false); }}
                        disabled={enviando}
                        style={{ marginRight: "12px" }}
                      >
                        Cerrar
                      </button>
                      <button 
                        type="submit" 
                        className="btn-guardar" 
                        disabled={enviando || !archivoPDF}
                      >
                        {enviando ? "Enviando..." : "POSTULARSE"}
                      </button>
                    </div>
                  </form>
                </>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DetalleEmpleo;
