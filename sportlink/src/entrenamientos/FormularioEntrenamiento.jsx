import React, { useState, useEffect } from 'react';
import useVistaPrevia from '../components/useVistaPrevia.js';
import RecortadorImagen from '../components/RecortadorImagen.jsx'
import { ASPECTOS } from '../components/aspectosImagen.js';
import './FormularioEntrenamiento.css';
import CustomSelect from '../components/CustomSelect.jsx';
import InputDireccionOSM from '../components/maps/InputDireccionOSM.jsx';
import api from '../axiosConfig.js';
import '../components/vinculacion.css';

const MAX_TITULO = 45;

const deportesDisponibles = [
  { id: 1, nombre: 'Fútbol' },
  { id: 2, nombre: 'Basket' },
  { id: 3, nombre: 'Tenis' },
  { id: 4, nombre: 'Voley' },
  { id: 5, nombre: 'Pádel' },
  { id: 6, nombre: 'Rugby' },
  { id: 7, nombre: 'Hockey' },
  { id: 8, nombre: 'Natación' },
  { id: 9, nombre: 'Atletismo' },
  { id: 10, nombre: 'Ciclismo' },
  { id: 11, nombre: 'Boxeo' },
  { id: 12, nombre: 'Artes Marciales' },
  { id: 13, nombre: 'Handball' },
  { id: 14, nombre: 'Béisbol' },
  { id: 15, nombre: 'Golf' }
];

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 0, nombre: 'Domingo' }
];

const FormularioEntrenamiento = ({
  entrenamiento,
  usuarioActual,
  onGuardar,
  onCancelar
}) => {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fechaentr, setFechaentr] = useState('');
  const [horainicio, setHorainicio] = useState('');
  const [horafin, setHorafin] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [direccion, setDireccion] = useState('');
  const [latitud, setLatitud] = useState(null);
  const [longitud, setLongitud] = useState(null);
  const [iddeporte, setIddeporte] = useState('');
  const [idsDeportesEntrenador, setIdsDeportesEntrenador] = useState(null);
  const [precio, setPrecio] = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [genero, setGenero] = useState('Mixto');
  const [nivel, setNivel] = useState('Principiante');
  const [estado, setEstado] = useState(true);

  // Sedes frecuentes
  const [sedesFrecuentes, setSedesFrecuentes] = useState([]);
  const [sedeSeleccionada, setSedeSeleccionada] = useState('');
  const [guardandoSede, setGuardandoSede] = useState(false);

  // Recurrencia y múltiples turnos
  const [esRecurrente, setEsRecurrente] = useState(false);
  const [diasSeleccionados, setDiasSeleccionados] = useState([]);
  const [semanasRecurrencia, setSemanasRecurrencia] = useState(4); // 4 semanas por defecto
  const [turnosHorarios, setTurnosHorarios] = useState([]); // [{ horainicio, horafin, cantidad }]
  const [nuevoTurnoInicio, setNuevoTurnoInicio] = useState('');
  const [nuevoTurnoFin, setNuevoTurnoFin] = useState('');
  const [nuevoTurnoCupo, setNuevoTurnoCupo] = useState(10);

  const esClub = String(usuarioActual?.tipousuario || '').toLowerCase() === 'club';
  const [entrenadoresClub, setEntrenadoresClub] = useState([]);
  const [idEntrenadorElegido, setIdEntrenadorElegido] = useState('');
  const [clubDelEntrenador, setClubDelEntrenador] = useState(null);

  const [archivo, setArchivo] = useState(null);
  const [imagenUrlExistente, setImagenUrlExistente] = useState('');
  const [imagenPendiente, setImagenPendiente] = useState(null);
  const vistaPrevia = useVistaPrevia(archivo);

  const [errores, setErrores] = useState({});
  const [loading, setLoading] = useState(false);

  // Cargar sedes frecuentes
  useEffect(() => {
    api.get('/api/sedes')
      .then(res => setSedesFrecuentes(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (entrenamiento) return;
    let cancelado = false;
    if (esClub) {
      api.get('/api/vinculaciones/mis-entrenadores')
        .then((res) => { if (!cancelado) setEntrenadoresClub(Array.isArray(res.data) ? res.data : []); })
        .catch((err) => console.error('No se pudieron cargar los entrenadores del club:', err));
    } else if (String(usuarioActual?.tipousuario || '').toLowerCase() === 'entrenador') {
      api.get('/api/vinculaciones/mi-club')
        .then((res) => { if (!cancelado) setClubDelEntrenador(res.data || null); })
        .catch((err) => console.error('No se pudo verificar el club del entrenador:', err));
    }
    return () => { cancelado = true; };
  }, [esClub, usuarioActual?.tipousuario, entrenamiento]);

  useEffect(() => {
    const idEntrenador = esClub ? idEntrenadorElegido : usuarioActual?.identrenador;
    if (!idEntrenador) return;
    let cancelado = false;
    api.get(`/api/entrenadores/${idEntrenador}`)
      .then((res) => {
        if (cancelado) return;
        const ids = (res.data?.deportes || []).map((d) => Number(d.iddeporte));
        setIdsDeportesEntrenador(ids);
        setIddeporte((actual) => (!entrenamiento && ids.length && !ids.includes(Number(actual)) ? ids[0] : actual));
      })
      .catch((err) => console.error('No se pudieron cargar los deportes del entrenador:', err));
    return () => { cancelado = true; };
  }, [usuarioActual?.identrenador, idEntrenadorElegido, esClub, entrenamiento]);

  useEffect(() => {
    if (entrenamiento) {
      setTitulo(entrenamiento.titulo || '');
      setDescripcion(entrenamiento.descripcion || '');
      setFechaentr(entrenamiento.fechaentr ? String(entrenamiento.fechaentr).substring(0, 10) : '');
      setHorainicio(entrenamiento.horainicio ? String(entrenamiento.horainicio).substring(0, 5) : '');
      setHorafin(entrenamiento.horafin ? String(entrenamiento.horafin).substring(0, 5) : '');
      setUbicacion(entrenamiento.ubicacion || '');
      setDireccion(entrenamiento.direccion || '');
      setLatitud(entrenamiento.latitud ?? null);
      setLongitud(entrenamiento.longitud ?? null);
      setIddeporte(entrenamiento.iddeporte || entrenamiento.deporte?.iddeporte || '');
      setPrecio(entrenamiento.precio ?? 0);
      setCantidad(entrenamiento.cantidad ?? 1);
      setGenero(entrenamiento.genero || 'Mixto');
      setNivel(entrenamiento.nivel || 'Principiante');
      setEstado(typeof entrenamiento.estado === 'boolean' ? entrenamiento.estado : true);
      setImagenUrlExistente(entrenamiento.imagen || '');
    } else {
      setTitulo('');
      setDescripcion('');
      const manana = new Date();
      manana.setDate(manana.getDate() + 1);
      const pad = (n) => String(n).padStart(2, '0');
      setFechaentr(`${manana.getFullYear()}-${pad(manana.getMonth() + 1)}-${pad(manana.getDate())}`);
      setHorainicio('');
      setHorafin('');
      setUbicacion('Cancha 1');
      setDireccion('');
      setLatitud(null);
      setLongitud(null);
      setIddeporte('');
      setPrecio(0);
      setCantidad(10);
      setGenero('Mixto');
      setNivel('Principiante');
      setEstado(true);
      setImagenUrlExistente('');
    }
    setArchivo(null);
  }, [entrenamiento]);

  const seleccionarSedeFrecuente = (idsede) => {
    setSedeSeleccionada(idsede);
    if (!idsede) return;
    const s = sedesFrecuentes.find(item => String(item.idsede) === String(idsede));
    if (s) {
      setUbicacion(s.alias || s.ubicacion || '');
      setDireccion(s.direccion || '');
      setLatitud(s.latitud);
      setLongitud(s.longitud);
    }
  };

  const guardarUbicacionComoSede = async () => {
    if (!direccion.trim()) {
      alert('Primero ingresá o seleccioná una dirección en el mapa.');
      return;
    }
    const alias = prompt('Nombre para recordar esta sede (ej: Cancha Central, Predio Sol):', ubicacion || 'Mi Sede');
    if (!alias) return;

    setGuardandoSede(true);
    try {
      const res = await api.post('/api/sedes', {
        alias,
        direccion,
        ubicacion,
        latitud,
        longitud
      });
      setSedesFrecuentes(prev => [res.data, ...prev]);
      setSedeSeleccionada(res.data.idsede);
      alert('¡Sede guardada en tus lugares frecuentes!');
    } catch {
      alert('No se pudo guardar la sede.');
    } finally {
      setGuardandoSede(false);
    }
  };

  const toggleDia = (diaId) => {
    setDiasSeleccionados(prev => 
      prev.includes(diaId) ? prev.filter(d => d !== diaId) : [...prev, diaId]
    );
  };

  const agregarTurno = () => {
    if (!nuevoTurnoInicio || !nuevoTurnoFin) {
      alert('Ingresá hora de inicio y hora de fin del turno.');
      return;
    }
    if (nuevoTurnoFin <= nuevoTurnoInicio) {
      alert('La hora de fin debe ser posterior a la de inicio.');
      return;
    }
    setTurnosHorarios(prev => [
      ...prev,
      { horainicio: nuevoTurnoInicio, horafin: nuevoTurnoFin, cantidad: nuevoTurnoCupo }
    ]);
    setNuevoTurnoInicio('');
    setNuevoTurnoFin('');
  };

  const eliminarTurno = (idx) => {
    setTurnosHorarios(prev => prev.filter((_, i) => i !== idx));
  };

  // Calcular lista de sesiones si hay recurrencia o múltiples turnos
  const calcularSesionesGeneradas = () => {
    const turnosBase = turnosHorarios.length > 0
      ? turnosHorarios
      : [{ horainicio, horafin, cantidad }];

    if (!esRecurrente || diasSeleccionados.length === 0) {
      return turnosBase.map(t => ({
        fechaentr,
        horainicio: t.horainicio,
        horafin: t.horafin,
        cantidad: t.cantidad
      }));
    }

    const sesiones = [];
    const fechaInicio = new Date(`${fechaentr}T12:00:00`);
    const totalDias = semanasRecurrencia * 7;

    for (let i = 0; i < totalDias; i++) {
      const fechaActual = new Date(fechaInicio);
      fechaActual.setDate(fechaInicio.getDate() + i);
      const diaSemana = fechaActual.getDay();

      if (diasSeleccionados.includes(diaSemana)) {
        const yyyy = fechaActual.getFullYear();
        const mm = String(fechaActual.getMonth() + 1).padStart(2, '0');
        const dd = String(fechaActual.getDate()).padStart(2, '0');
        const fStr = `${yyyy}-${mm}-${dd}`;

        turnosBase.forEach(t => {
          sesiones.push({
            fechaentr: fStr,
            horainicio: t.horainicio,
            horafin: t.horafin,
            cantidad: t.cantidad
          });
        });
      }
    }
    return sesiones;
  };

  const validarFormulario = () => {
    const nuevosErrores = {};
    if (!titulo || titulo.trim().length < 3) {
      nuevosErrores.titulo = 'El título debe tener al menos 3 caracteres';
    }
    if (titulo && titulo.trim().length > MAX_TITULO) {
      nuevosErrores.titulo = `El título no puede superar los ${MAX_TITULO} caracteres`;
    }
    if (!descripcion || descripcion.trim().length < 10) {
      nuevosErrores.descripcion = 'La descripción debe tener al menos 10 caracteres';
    }
    if (!fechaentr) {
      nuevosErrores.fechaentr = 'La fecha es requerida';
    }
    if (turnosHorarios.length === 0) {
      if (!horainicio) nuevosErrores.horainicio = 'La hora de inicio es requerida';
      if (!horafin) nuevosErrores.horafin = 'La hora de fin es requerida';
      if (horainicio && horafin && horafin <= horainicio) {
        nuevosErrores.horafin = 'La hora de fin debe ser posterior a la de inicio';
      }
    }
    if (!direccion && !ubicacion) {
      nuevosErrores.ubicacion = 'La ubicación o dirección es requerida';
    }
    if (!iddeporte) {
      nuevosErrores.iddeporte = 'Debes seleccionar un deporte';
    }
    if (!archivo && !imagenUrlExistente) {
      nuevosErrores.archivo = 'La imagen es obligatoria';
    }
    if (esClub && !idEntrenadorElegido && !entrenamiento) {
      nuevosErrores.identrenador = 'Debes seleccionar el entrenador a cargo';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    setLoading(true);
    const sesiones = (!entrenamiento && (esRecurrente || turnosHorarios.length > 0))
      ? calcularSesionesGeneradas()
      : null;

    const formData = new FormData();
    formData.append('titulo', titulo.trim());
    formData.append('descripcion', descripcion.trim());
    formData.append('fechaentr', fechaentr);
    formData.append('horainicio', horainicio || (turnosHorarios[0]?.horainicio ?? ''));
    formData.append('horafin', horafin || (turnosHorarios[0]?.horafin ?? ''));
    formData.append('ubicacion', ubicacion.trim());
    formData.append('direccion', (direccion || ubicacion).trim());
    if (latitud != null && !isNaN(Number(latitud))) formData.append('latitud', String(latitud));
    if (longitud != null && !isNaN(Number(longitud))) formData.append('longitud', String(longitud));
    formData.append('iddeporte', iddeporte);
    formData.append('precio', precio);
    formData.append('cantidad', cantidad);
    formData.append('genero', genero);
    formData.append('nivel', nivel);
    formData.append('estado', estado);

    if (sesiones && sesiones.length > 1) {
      formData.append('turnos', JSON.stringify(sesiones));
    }

    if (esClub) {
      formData.append('identrenador', idEntrenadorElegido);
    } else if (usuarioActual?.identrenador) {
      formData.append('identrenador', usuarioActual.identrenador);
    }

    if (archivo) {
      formData.append('imagen', archivo);
    } else if (imagenUrlExistente) {
      formData.append('imagen', imagenUrlExistente);
    }

    try {
      await onGuardar(formData);
    } catch (err) {
      const mensajeBackend = err.response?.data?.error;
      setErrores({ general: mensajeBackend || 'Ocurrió un error al procesar el entrenamiento en el servidor.' });
    } finally {
      setLoading(false);
    }
  };

  const sesionesCalculadas = (!entrenamiento && (esRecurrente || turnosHorarios.length > 0)) 
    ? calcularSesionesGeneradas() 
    : [];

  return (
    <form className="formulario-entrenamiento" onSubmit={handleSubmit}>
      {errores.general && <div className="form-error-banner">{errores.general}</div>}

      {!esClub && clubDelEntrenador && (
        <div className="vinc-aviso">
          Este entrenamiento se publicará respaldado por <strong>&nbsp;{clubDelEntrenador.nombre}&nbsp;</strong>.
        </div>
      )}

      {esClub && !entrenamiento && (
        <div className="form-grupo">
          <label className="form-label">Entrenador a cargo<span>*</span></label>
          <CustomSelect
            value={idEntrenadorElegido}
            onChange={(e) => setIdEntrenadorElegido(e.target.value)}
            options={[
              { value: '', label: 'Seleccionar entrenador vinculado...' },
              ...entrenadoresClub.map(e => ({ value: e.identrenador, label: `${e.nombre} ${e.apellido}` }))
            ]}
          />
          {errores.identrenador && <span className="error-feedback">{errores.identrenador}</span>}
        </div>
      )}

      {/* Título */}
      <div className="form-grupo">
        <div className="form-ayuda-fila">
          <label className="form-label">Título del Entrenamiento<span>*</span></label>
          <span className={`form-contador ${titulo.length > MAX_TITULO - 5 ? 'is-cerca' : ''}`}>{titulo.length}/{MAX_TITULO}</span>
        </div>
        <input
          type="text"
          className="form-input"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={MAX_TITULO}
          placeholder="ej. Entrenamiento Táctico y Físico"
          required
        />
        {errores.titulo && <span className="error-feedback">{errores.titulo}</span>}
      </div>

      {/* Descripción */}
      <div className="form-grupo">
        <label className="form-label">Descripción<span>*</span></label>
        <textarea
          className="form-textarea"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          rows="3"
          placeholder="Detalles del entrenamiento, materiales a traer, objetivos..."
          required
        />
        {errores.descripcion && <span className="error-feedback">{errores.descripcion}</span>}
      </div>

      {/* Selector de Sedes Frecuentes */}
      {sedesFrecuentes.length > 0 && (
        <div className="form-grupo">
          <div className="sedes-frecuentes-barra">
            <label className="form-label">Usar sede guardada</label>
          </div>
          <CustomSelect
            value={sedeSeleccionada}
            onChange={(e) => seleccionarSedeFrecuente(e.target.value)}
            options={[
              { value: '', label: 'Elegir una sede habitual...' },
              ...sedesFrecuentes.map(s => ({ value: s.idsede, label: `📍 ${s.alias} (${s.direccion})` }))
            ]}
          />
        </div>
      )}

      {/* Ubicación y Mapa */}
      <div className="form-fila-doble">
        <div className="form-grupo">
          <div className="sedes-frecuentes-barra">
            <label className="form-label">Dirección (mapa)<span>*</span></label>
            {direccion && (
              <button type="button" className="btn-guardar-sede" onClick={guardarUbicacionComoSede} disabled={guardandoSede}>
                ⭐ Guardar como sede habitual
              </button>
            )}
          </div>
          <InputDireccionOSM
            direccionInicial={direccion}
            latitudInicial={latitud}
            longitudInicial={longitud}
            onSeleccionarUbicacion={(dir) => {
              setDireccion(dir.direccion);
              setLatitud(dir.latitud);
              setLongitud(dir.longitud);
              if (!ubicacion) setUbicacion(dir.direccion.split(',')[0]);
            }}
          />
        </div>

        <div className="form-grupo">
          <label className="form-label">Referencia o Cancha<span>*</span></label>
          <input
            type="text"
            className="form-input"
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="ej. Cancha Auxiliar N° 2, Gimnasio"
          />
          {errores.ubicacion && <span className="error-feedback">{errores.ubicacion}</span>}
        </div>
      </div>

      {/* Fecha base */}
      <div className="form-grupo">
        <label className="form-label">Fecha {esRecurrente ? 'de inicio' : ''}<span>*</span></label>
        <input
          type="date"
          className="form-input"
          value={fechaentr}
          onChange={(e) => setFechaentr(e.target.value)}
          required
        />
        {errores.fechaentr && <span className="error-feedback">{errores.fechaentr}</span>}
      </div>

      {/* ── SECCIÓN DE MÚLTIPLES TURNOS Y RECURRENCIA (Solo en creación) ── */}
      {!entrenamiento && (
        <div className="panel-batch-box">
          <div className="panel-batch-header">
            <span className="panel-batch-title">⚡ Turnos y Horarios</span>
            <div className="checkbox-row">
              <input
                type="checkbox"
                id="checkRecurrente"
                checked={esRecurrente}
                onChange={(e) => setEsRecurrente(e.target.checked)}
                className="checkbox-input"
              />
              <label htmlFor="checkRecurrente" className="form-label checkbox-label">Repetir semanalmente</label>
            </div>
          </div>

          {esRecurrente && (
            <div>
              <label className="form-label" style={{ fontSize: '13px' }}>Días que se dictará:</label>
              <div className="chips-dias-container">
                {DIAS_SEMANA.map(d => (
                  <button
                    key={d.id}
                    type="button"
                    className={`chip-dia ${diasSeleccionados.includes(d.id) ? 'is-active' : ''}`}
                    onClick={() => toggleDia(d.id)}
                  >
                    {d.nombre}
                  </button>
                ))}
              </div>
              <div className="form-fila-doble" style={{ marginBottom: 12 }}>
                <div className="form-grupo">
                  <label className="form-label" style={{ fontSize: '13px' }}>Durante cuántas semanas:</label>
                  <CustomSelect
                    value={semanasRecurrencia}
                    onChange={(e) => setSemanasRecurrencia(Number(e.target.value))}
                    options={[
                      { value: 2, label: '2 semanas' },
                      { value: 4, label: '1 mes (4 semanas)' },
                      { value: 8, label: '2 meses (8 semanas)' },
                      { value: 12, label: '3 meses (12 semanas)' }
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Turno simple o lista de turnos por día */}
          {turnosHorarios.length === 0 ? (
            <div>
              <div className="form-fila-doble">
                <div className="form-grupo">
                  <label className="form-label">Hora inicio<span>*</span></label>
                  <input
                    type="time"
                    className="form-input"
                    value={horainicio}
                    onChange={(e) => setHorainicio(e.target.value)}
                  />
                  {errores.horainicio && <span className="error-feedback">{errores.horainicio}</span>}
                </div>
                <div className="form-grupo">
                  <label className="form-label">Hora fin<span>*</span></label>
                  <input
                    type="time"
                    className="form-input"
                    value={horafin}
                    onChange={(e) => setHorafin(e.target.value)}
                  />
                  {errores.horafin && <span className="error-feedback">{errores.horafin}</span>}
                </div>
              </div>
              <button
                type="button"
                className="btn-agregar-turno"
                onClick={() => {
                  if (horainicio && horafin) {
                    setTurnosHorarios([{ horainicio, horafin, cantidad }]);
                    setHorainicio('');
                    setHorafin('');
                  } else {
                    setTurnosHorarios([{ horainicio: '14:00', horafin: '15:00', cantidad }]);
                  }
                }}
              >
                + Configurar múltiples turnos en el día
              </button>
            </div>
          ) : (
            <div>
              <label className="form-label" style={{ fontSize: '13px' }}>Turnos diarios configurados:</label>
              <div className="turnos-lista">
                {turnosHorarios.map((t, idx) => (
                  <div key={idx} className="turno-item">
                    <span className="turno-item-info">
                      ⏰ <strong>{t.horainicio} a {t.horafin} hs</strong> — Cupo: {t.cantidad} jugadores
                    </span>
                    <button type="button" className="btn-eliminar-turno" onClick={() => eliminarTurno(idx)}>✕ Quitar</button>
                  </div>
                ))}
              </div>

              {/* Agregar otro turno */}
              <div className="form-fila-doble" style={{ marginTop: 12 }}>
                <div className="form-grupo">
                  <input
                    type="time"
                    className="form-input"
                    value={nuevoTurnoInicio}
                    onChange={(e) => setNuevoTurnoInicio(e.target.value)}
                    placeholder="Inicio"
                  />
                </div>
                <div className="form-grupo">
                  <input
                    type="time"
                    className="form-input"
                    value={nuevoTurnoFin}
                    onChange={(e) => setNuevoTurnoFin(e.target.value)}
                    placeholder="Fin"
                  />
                </div>
                <div className="form-grupo" style={{ maxWidth: 90 }}>
                  <input
                    type="number"
                    className="form-input"
                    value={nuevoTurnoCupo}
                    onChange={(e) => setNuevoTurnoCupo(Number(e.target.value))}
                    min="1"
                    title="Cupo"
                  />
                </div>
                <button type="button" className="btn-agregar-turno" style={{ marginTop: 0, height: 42 }} onClick={agregarTurno}>
                  + Añadir
                </button>
              </div>
            </div>
          )}

          {sesionesCalculadas.length > 1 && (
            <div className="resumen-lote-tag">
              ✨ Se crearán automáticamente <strong>{sesionesCalculadas.length} entrenamientos</strong> en el calendario.
            </div>
          )}
        </div>
      )}

      {/* Si es edición, mostramos horario simple tradicional */}
      {entrenamiento && (
        <div className="form-fila-doble">
          <div className="form-grupo">
            <label className="form-label">Hora inicio<span>*</span></label>
            <input
              type="time"
              className="form-input"
              value={horainicio}
              onChange={(e) => setHorainicio(e.target.value)}
            />
          </div>
          <div className="form-grupo">
            <label className="form-label">Hora fin<span>*</span></label>
            <input
              type="time"
              className="form-input"
              value={horafin}
              onChange={(e) => setHorafin(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Precio y Cupo por defecto */}
      <div className="form-fila-doble">
        <div className="form-grupo">
          <label className="form-label">Precio ($)<span>*</span></label>
          <input
            type="number"
            className="form-input"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            min="0"
            required
          />
          {errores.precio && <span className="error-feedback">{errores.precio}</span>}
        </div>

        <div className="form-grupo">
          <label className="form-label">Cupo por sesión<span>*</span></label>
          <input
            type="number"
            className="form-input"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            min="1"
            required
          />
          {errores.cantidad && <span className="error-feedback">{errores.cantidad}</span>}
        </div>
      </div>

      {/* Deporte y Nivel */}
      <div className="form-fila-doble">
        <div className="form-grupo">
          <label className="form-label">Deporte</label>
          <CustomSelect
            value={iddeporte}
            onChange={(e) => setIddeporte(Number(e.target.value))}
            options={deportesDisponibles
              .filter(d => (idsDeportesEntrenador || []).includes(d.id) || d.id === Number(entrenamiento?.iddeporte))
              .map(d => ({ value: d.id, label: d.nombre }))}
          />
          {errores.iddeporte && <span className="error-feedback">{errores.iddeporte}</span>}
        </div>

        <div className="form-grupo">
          <label className="form-label">Nivel<span>*</span></label>
          <CustomSelect
            value={nivel}
            onChange={(e) => setNivel(e.target.value)}
            options={[
              { value: 'Principiante', label: 'Principiante' },
              { value: 'Intermedio', label: 'Intermedio' },
              { value: 'Avanzado', label: 'Avanzado' }
            ]}
          />
          {errores.nivel && <span className="error-feedback">{errores.nivel}</span>}
        </div>
      </div>

      {/* Género */}
      <div className="form-grupo">
        <label className="form-label">Género<span>*</span></label>
        <CustomSelect
          value={genero}
          onChange={(e) => setGenero(e.target.value)}
          options={[
            { value: 'Mixto', label: 'Mixto' },
            { value: 'Masculino', label: 'Masculino' },
            { value: 'Femenino', label: 'Femenino' }
          ]}
        />
        {errores.genero && <span className="error-feedback">{errores.genero}</span>}
      </div>

      {/* Estado */}
      <div className="form-grupo">
        <div className="checkbox-row">
          <input
            type="checkbox"
            id="estadoActivo"
            checked={estado}
            onChange={(e) => setEstado(e.target.checked)}
            className="checkbox-input"
          />
          <label htmlFor="estadoActivo" className="form-label checkbox-label">Entrenamiento activo</label>
        </div>
      </div>

      {/* Imagen */}
      <div className="form-grupo">
        <label className="form-label">Imagen del Entrenamiento<span>*</span></label>
        {imagenUrlExistente && !archivo ? (
          <div className="adjunto-info">
            <span className="adjunto-nombre">📂 {imagenUrlExistente.split('/').pop()}</span>
            <button type="button" className="btn-eliminar-adjunto" onClick={() => setImagenUrlExistente('')}>
              Reemplazar
            </button>
          </div>
        ) : (
          <label className="file-upload-box">
            <input
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setImagenPendiente(f);
              }}
              accept=".png,.jpg,.jpeg,.webp"
            />
            <div className="file-upload-icon">📤</div>
            <div className="file-upload-text">
              {archivo ? 'Imagen lista. Hacé clic para elegir otra' : 'Haz clic para subir la imagen del entrenamiento'}
            </div>
          </label>
        )}
        {vistaPrevia && (
          <img src={vistaPrevia} alt="Vista previa" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', marginTop: 10 }} />
        )}
        {imagenPendiente && (
          <RecortadorImagen
            archivo={imagenPendiente}
            aspecto={ASPECTOS.tarjeta}
            titulo="Imagen del entrenamiento"
            onCancelar={() => setImagenPendiente(null)}
            onConfirmar={(f) => { setArchivo(f); setImagenPendiente(null); }}
          />
        )}
        {errores.archivo && <span className="error-feedback">{errores.archivo}</span>}
      </div>

      <div className="form-acciones">
        <button type="button" className="btn-cancelar" onClick={onCancelar} disabled={loading}>
          Cancelar
        </button>
        <button type="submit" className="btn-guardar" disabled={loading}>
          {loading ? 'Guardando...' : (sesionesCalculadas.length > 1 ? `Publicar ${sesionesCalculadas.length} entrenamientos` : 'Guardar Entrenamiento')}
        </button>
      </div>
    </form>
  );
};

export default FormularioEntrenamiento;
