
import { useEffect, useState } from 'react'
import {
  Plus, ClipboardCheck, Save, Send, RefreshCw, LoaderCircle,
  Trash2, Eye, ArrowLeft, CheckCircle, AlertCircle, Users, Pencil, X
} from 'lucide-react'
import { supabase } from './supabase'

const MARCAS = ['TECNO', 'XIAOMI', 'SHARP']

export default function AdminEvaluaciones() {
  const [evaluaciones, setEvaluaciones] = useState([])
  const [evaluacionActiva, setEvaluacionActiva] = useState(null)
  const [preguntas, setPreguntas] = useState([])
  const [resultados, setResultados] = useState([])
  const [perfiles, setPerfiles] = useState({})
  const [vista, setVista] = useState('lista')
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [marca, setMarca] = useState('TECNO')

  const [editandoDatos, setEditandoDatos] = useState(false)
  const [tituloEdicion, setTituloEdicion] = useState('')
  const [descripcionEdicion, setDescripcionEdicion] = useState('')
  const [marcaEdicion, setMarcaEdicion] = useState('TECNO')

  const [pregunta, setPregunta] = useState('')
  const [opciones, setOpciones] = useState(['', '', '', ''])
  const [correcta, setCorrecta] = useState(0)

  const [preguntaEditando, setPreguntaEditando] = useState(null)
  const [textoPreguntaEdicion, setTextoPreguntaEdicion] = useState('')
  const [opcionesEdicion, setOpcionesEdicion] = useState([])
  const [correctaEdicion, setCorrectaEdicion] = useState(0)

  useEffect(() => {
    cargarEvaluaciones()
  }, [])

  async function cargarEvaluaciones() {
    setCargando(true)
    setError('')

    const { data, error } = await supabase
      .from('evaluaciones')
      .select('*')
      .order('creado_en', { ascending: false })

    if (error) {
      setError(error.message)
      setEvaluaciones([])
    } else {
      setEvaluaciones(data || [])
    }

    setCargando(false)
  }

  async function crearEvaluacion(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (!titulo.trim()) {
      setError('Escribe un título para la evaluación.')
      return
    }

    setGuardando(true)

    try {
      const { data: usuarioData, error: usuarioError } =
        await supabase.auth.getUser()

      if (usuarioError || !usuarioData.user) {
        throw new Error('No se pudo identificar al administrador.')
      }

      const { data, error } = await supabase
        .from('evaluaciones')
        .insert({
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          marca,
          estado: 'borrador',
          creado_por: usuarioData.user.id
        })
        .select()
        .single()

      if (error) throw error

      setTitulo('')
      setDescripcion('')
      setMarca('TECNO')
      setEvaluacionActiva(data)
      setPreguntas([])
      setVista('editor')
      setMensaje('Evaluación creada como borrador.')
      await cargarEvaluaciones()
    } catch (err) {
      setError(err.message || 'No se pudo crear la evaluación.')
    } finally {
      setGuardando(false)
    }
  }

  async function abrirEvaluacion(item) {
    setCargando(true)
    setError('')
    setMensaje('')
    setEditandoDatos(false)
    setPreguntaEditando(null)

    const { data, error } = await supabase
      .from('evaluacion_preguntas')
      .select(`
        id,
        pregunta,
        orden,
        evaluacion_opciones (
          id,
          texto,
          es_correcta,
          orden
        )
      `)
      .eq('evaluacion_id', item.id)
      .order('orden', { ascending: true })

    if (error) {
      setError(error.message)
      setCargando(false)
      return
    }

    const preguntasOrdenadas = (data || []).map(p => ({
      ...p,
      evaluacion_opciones: [...(p.evaluacion_opciones || [])]
        .sort((a, b) => a.orden - b.orden)
    }))

    setEvaluacionActiva(item)
    setTituloEdicion(item.titulo || '')
    setDescripcionEdicion(item.descripcion || '')
    setMarcaEdicion(item.marca || 'TECNO')
    setPreguntas(preguntasOrdenadas)
    setPregunta('')
    setOpciones(['', '', '', ''])
    setCorrecta(0)
    setVista('editor')
    setCargando(false)
  }

  async function guardarDatosEvaluacion(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (!tituloEdicion.trim()) {
      setError('El título no puede quedar vacío.')
      return
    }

    setGuardando(true)

    const { data, error } = await supabase
      .from('evaluaciones')
      .update({
        titulo: tituloEdicion.trim(),
        descripcion: descripcionEdicion.trim(),
        marca: marcaEdicion
      })
      .eq('id', evaluacionActiva.id)
      .select()
      .single()

    setGuardando(false)

    if (error) {
      setError(error.message)
      return
    }

    setEvaluacionActiva(data)
    setEditandoDatos(false)
    setMensaje('Datos de la evaluación actualizados.')
    await cargarEvaluaciones()
  }

  async function agregarPregunta(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    const opcionesValidas = opciones
      .map((texto, indice) => ({
        texto: texto.trim(),
        es_correcta: indice === correcta,
        orden: indice + 1
      }))
      .filter(opcion => opcion.texto)

    if (!pregunta.trim()) {
      setError('Escribe el enunciado de la pregunta.')
      return
    }

    if (opcionesValidas.length < 2) {
      setError('Agrega al menos dos alternativas.')
      return
    }

    if (!opcionesValidas.some(opcion => opcion.es_correcta)) {
      setError('Selecciona una respuesta correcta.')
      return
    }

    setGuardando(true)

    try {
      const { data: nuevaPregunta, error: preguntaError } = await supabase
        .from('evaluacion_preguntas')
        .insert({
          evaluacion_id: evaluacionActiva.id,
          pregunta: pregunta.trim(),
          orden: preguntas.length + 1
        })
        .select()
        .single()

      if (preguntaError) throw preguntaError

      const opcionesParaGuardar = opcionesValidas.map(opcion => ({
        ...opcion,
        pregunta_id: nuevaPregunta.id
      }))

      const { error: opcionesError } = await supabase
        .from('evaluacion_opciones')
        .insert(opcionesParaGuardar)

      if (opcionesError) {
        await supabase
          .from('evaluacion_preguntas')
          .delete()
          .eq('id', nuevaPregunta.id)

        throw opcionesError
      }

      setPregunta('')
      setOpciones(['', '', '', ''])
      setCorrecta(0)
      setMensaje('Pregunta agregada correctamente.')
      await abrirEvaluacion(evaluacionActiva)
    } catch (err) {
      setError(err.message || 'No se pudo agregar la pregunta.')
    } finally {
      setGuardando(false)
    }
  }

  function iniciarEdicionPregunta(item) {
    const alternativas = [...item.evaluacion_opciones]
      .sort((a, b) => a.orden - b.orden)

    setPreguntaEditando(item.id)
    setTextoPreguntaEdicion(item.pregunta)
    setOpcionesEdicion(alternativas.map(o => ({ ...o })))
    setCorrectaEdicion(
      Math.max(0, alternativas.findIndex(o => o.es_correcta))
    )
    setError('')
    setMensaje('')
  }

  function actualizarOpcionEdicion(indice, valor) {
    setOpcionesEdicion(actuales =>
      actuales.map((opcion, i) =>
        i === indice ? { ...opcion, texto: valor } : opcion
      )
    )
  }

  async function guardarEdicionPregunta(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    const item = preguntas.find(p => p.id === preguntaEditando)

    if (!item) {
      setError('No se encontró la pregunta.')
      return
    }

    setGuardando(true)

    try {
      // En evaluaciones publicadas solo se modifica la alternativa correcta.
      // Se conservan los textos y los IDs para no alterar los intentos existentes.
      if (evaluacionActiva.estado === 'publicada') {
        const alternativaCorrecta = opcionesEdicion[correctaEdicion]

        if (!alternativaCorrecta?.id) {
          throw new Error('No se encontró la alternativa seleccionada.')
        }

        const { error: desmarcarError } = await supabase
          .from('evaluacion_opciones')
          .update({ es_correcta: false })
          .eq('pregunta_id', preguntaEditando)

        if (desmarcarError) throw desmarcarError

        const { error: marcarError } = await supabase
          .from('evaluacion_opciones')
          .update({ es_correcta: true })
          .eq('id', alternativaCorrecta.id)

        if (marcarError) throw marcarError

        setPreguntaEditando(null)
        setMensaje('Respuesta correcta actualizada. Los intentos y las notas existentes se conservaron.')
        await abrirEvaluacion(evaluacionActiva)
        return
      }

      // Edición completa para evaluaciones en borrador.
      const opcionesValidas = opcionesEdicion.filter(
        o => o.texto.trim()
      )

      if (!textoPreguntaEdicion.trim()) {
        throw new Error('El enunciado no puede quedar vacío.')
      }

      if (opcionesValidas.length < 2) {
        throw new Error('La pregunta debe tener al menos dos alternativas.')
      }

      if (!opcionesValidas[correctaEdicion]) {
        throw new Error('Selecciona una respuesta correcta válida.')
      }

      const { error: preguntaError } = await supabase
        .from('evaluacion_preguntas')
        .update({ pregunta: textoPreguntaEdicion.trim() })
        .eq('id', preguntaEditando)

      if (preguntaError) throw preguntaError

      const { error: desmarcarError } = await supabase
        .from('evaluacion_opciones')
        .update({ es_correcta: false })
        .eq('pregunta_id', preguntaEditando)

      if (desmarcarError) throw desmarcarError

      for (let i = 0; i < opcionesValidas.length; i++) {
        const opcion = opcionesValidas[i]
        const existente = item.evaluacion_opciones.find(
          o => o.id === opcion.id
        )

        const datos = {
          texto: opcion.texto.trim(),
          es_correcta: i === correctaEdicion,
          orden: i + 1
        }

        if (existente) {
          const { error } = await supabase
            .from('evaluacion_opciones')
            .update(datos)
            .eq('id', opcion.id)

          if (error) throw error
        } else {
          const { error } = await supabase
            .from('evaluacion_opciones')
            .insert({
              ...datos,
              pregunta_id: preguntaEditando
            })

          if (error) throw error
        }
      }

      const idsConservados = opcionesValidas
        .filter(o => o.id)
        .map(o => o.id)

      const idsEliminar = item.evaluacion_opciones
        .filter(o => !idsConservados.includes(o.id))
        .map(o => o.id)

      if (idsEliminar.length > 0) {
        const { error } = await supabase
          .from('evaluacion_opciones')
          .delete()
          .in('id', idsEliminar)

        if (error) throw error
      }

      setPreguntaEditando(null)
      setMensaje('Pregunta y alternativas actualizadas.')
      await abrirEvaluacion(evaluacionActiva)
    } catch (err) {
      setError(err.message || 'No se pudo guardar la pregunta.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarPregunta(item) {
    if (evaluacionActiva.estado !== 'borrador') return

    const confirmar = window.confirm(
      '¿Seguro que quieres eliminar esta pregunta y sus alternativas?'
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    const { error } = await supabase
      .from('evaluacion_preguntas')
      .delete()
      .eq('id', item.id)

    if (error) {
      setError(error.message)
      return
    }

    setMensaje('Pregunta eliminada.')
    await abrirEvaluacion(evaluacionActiva)
  }

  async function cambiarEstado(item, nuevoEstado) {
    setError('')
    setMensaje('')

    if (nuevoEstado === 'publicada' && preguntas.length === 0) {
      setError('Agrega al menos una pregunta antes de publicar.')
      return
    }

    if (nuevoEstado === 'publicada') {
      const incompletas = preguntas.some(
        p => !p.evaluacion_opciones ||
          p.evaluacion_opciones.length < 2 ||
          !p.evaluacion_opciones.some(o => o.es_correcta)
      )

      if (incompletas) {
        setError('Todas las preguntas deben tener al menos dos alternativas y una respuesta correcta.')
        return
      }
    }

    const confirmar = window.confirm(
      nuevoEstado === 'publicada'
        ? '¿Publicar esta evaluación? Los promotores podrán comenzar a responderla.'
        : '¿Cambiar el estado de esta evaluación?'
    )

    if (!confirmar) return

    setGuardando(true)

    const { error } = await supabase
      .from('evaluaciones')
      .update({ estado: nuevoEstado })
      .eq('id', item.id)

    setGuardando(false)

    if (error) {
      setError(error.message)
      return
    }

    const actualizada = { ...item, estado: nuevoEstado }
    setEvaluacionActiva(actualizada)
    setMensaje(`Evaluación ${nuevoEstado === 'publicada' ? 'publicada' : 'actualizada'} correctamente.`)
    await cargarEvaluaciones()
  }

  async function verResultados(item) {
    setCargando(true)
    setError('')
    setMensaje('')
    setEvaluacionActiva(item)

    const { data, error } = await supabase
      .from('evaluacion_intentos')
      .select('*')
      .eq('evaluacion_id', item.id)
      .order('realizado_en', { ascending: false })

    if (error) {
      setError(error.message)
      setCargando(false)
      return
    }

    const intentos = data || []
    const ids = [...new Set(intentos.map(i => i.usuario_id))]

    let perfilesMap = {}

    if (ids.length > 0) {
      const { data: usuarios, error: perfilesError } = await supabase
        .from('profiles')
        .select('id, nombre, email')
        .in('id', ids)

      if (perfilesError) {
        setError(perfilesError.message)
        setCargando(false)
        return
      }

      perfilesMap = Object.fromEntries(
        (usuarios || []).map(usuario => [usuario.id, usuario])
      )
    }

    setPerfiles(perfilesMap)
    setResultados(intentos)
    setVista('resultados')
    setCargando(false)
  }

  const promedio = resultados.length
    ? resultados.reduce((suma, item) => suma + Number(item.nota), 0) / resultados.length
    : 0

  const aprobados = resultados.filter(item => item.aprobado).length

  function actualizarOpcion(indice, valor) {
    setOpciones(actuales =>
      actuales.map((opcion, i) => i === indice ? valor : opcion)
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={18} />
          {mensaje}
        </div>
      )}

      {vista === 'lista' && (
        <div className="space-y-5">
          <form
            onSubmit={crearEvaluacion}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <h3 className="text-xl font-bold">Crear evaluación</h3>
              <p className="mt-1 text-sm text-slate-500">
                Primero crea la prueba. Después podrás agregar sus preguntas.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">Título</label>
                <input
                  required
                  value={titulo}
                  onChange={e => setTitulo(e.target.value)}
                  placeholder="Ej. Evaluación TECNO Spark 50"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Marca</label>
                <select
                  value={marca}
                  onChange={e => setMarca(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                >
                  {MARCAS.map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">Descripción</label>
              <textarea
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                rows={2}
                placeholder="Describe brevemente el contenido de la evaluación..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={guardando}
              className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {guardando
                ? <LoaderCircle size={17} className="animate-spin" />
                : <Plus size={17} />}
              Crear evaluación
            </button>
          </form>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">Evaluaciones creadas</h3>
              <p className="mt-1 text-sm text-slate-500">
                Administra tus pruebas y consulta sus resultados.
              </p>
            </div>
            <button
              onClick={cargarEvaluaciones}
              disabled={cargando}
              className="rounded-xl border border-slate-300 p-3 hover:bg-slate-50"
              title="Actualizar"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {cargando ? (
            <div className="rounded-xl bg-white p-8 text-center text-slate-500">
              <LoaderCircle className="mx-auto animate-spin" />
              <p className="mt-2 text-sm">Cargando evaluaciones...</p>
            </div>
          ) : evaluaciones.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <ClipboardCheck size={36} className="mx-auto text-slate-400" />
              <p className="mt-3 font-bold">Todavía no hay evaluaciones</p>
              <p className="mt-1 text-sm text-slate-500">
                Crea tu primera evaluación usando el formulario.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {evaluaciones.map(item => (
                <div key={item.id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1769AA]">
                        {item.marca}
                      </span>
                      <h4 className="mt-3 font-bold">{item.titulo}</h4>
                      {item.descripcion && (
                        <p className="mt-1 text-sm text-slate-500">{item.descripcion}</p>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      item.estado === 'publicada'
                        ? 'bg-green-100 text-green-700'
                        : item.estado === 'cerrada'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}>
                      {item.estado}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button
                      onClick={() => abrirEvaluacion(item)}
                      className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      <ClipboardCheck size={16} /> Preguntas
                    </button>
                    <button
                      onClick={() => abrirEvaluacion(item)}
                      className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      <Pencil size={16} /> Editar
                    </button>
                    <button
                      onClick={() => verResultados(item)}
                      className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      <Eye size={16} /> Resultados
                    </button>
                    {item.estado === 'publicada' && (
                      <button
                        onClick={() => cambiarEstado(item, 'cerrada')}
                        className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-700"
                      >
                        Cerrar prueba
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {vista === 'editor' && evaluacionActiva && (
        <div className="space-y-5">
          <button
            onClick={() => {
              setVista('lista')
              setError('')
              setMensaje('')
              cargarEvaluaciones()
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            <ArrowLeft size={17} /> Volver a evaluaciones
          </button>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#1769AA]">{evaluacionActiva.marca}</span>
                <h3 className="mt-1 text-xl font-black">{evaluacionActiva.titulo}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Estado: {evaluacionActiva.estado}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setEditandoDatos(!editandoDatos)}
                  className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                >
                  {editandoDatos ? <X size={16} /> : <Pencil size={16} />}
                  {editandoDatos ? 'Cancelar' : 'Editar datos'}
                </button>
                {evaluacionActiva.estado === 'borrador' && (
                  <button
                    onClick={() => cambiarEstado(evaluacionActiva, 'publicada')}
                    disabled={guardando || preguntas.length === 0}
                    className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    <Send size={16} /> Publicar evaluación
                  </button>
                )}
              </div>
            </div>

            {editandoDatos && (
              <form onSubmit={guardarDatosEvaluacion} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                <h4 className="font-bold">Editar datos de la evaluación</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">Título</label>
                    <input
                      required
                      value={tituloEdicion}
                      onChange={e => setTituloEdicion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold">Marca</label>
                    <select
                      value={marcaEdicion}
                      onChange={e => setMarcaEdicion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                    >
                      {MARCAS.map(item => <option key={item}>{item}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">Descripción</label>
                  <textarea
                    value={descripcionEdicion}
                    onChange={e => setDescripcionEdicion(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {guardando ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                  Guardar datos
                </button>
              </form>
            )}
          </div>

          {evaluacionActiva.estado === 'borrador' && (
            <form onSubmit={agregarPregunta} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-lg font-bold">Agregar pregunta</h3>
              <div>
                <label className="mb-2 block text-sm font-semibold">Enunciado</label>
                <textarea
                  required
                  value={pregunta}
                  onChange={e => setPregunta(e.target.value)}
                  rows={3}
                  placeholder="Escribe aquí la pregunta..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                />
              </div>
              <div className="space-y-3">
                <p className="text-sm font-semibold">Alternativas</p>
                {opciones.map((opcion, indice) => (
                  <div key={indice} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="respuesta-correcta"
                      checked={correcta === indice}
                      onChange={() => setCorrecta(indice)}
                      title="Marcar como correcta"
                      className="h-4 w-4 accent-[#1769AA]"
                    />
                    <span className="w-6 text-sm font-bold text-slate-500">
                      {String.fromCharCode(65 + indice)}.
                    </span>
                    <input
                      value={opcion}
                      onChange={e => actualizarOpcion(indice, e.target.value)}
                      placeholder={`Alternativa ${String.fromCharCode(65 + indice)}`}
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm"
                    />
                  </div>
                ))}
                <p className="text-xs text-slate-500">
                  Marca el círculo de la alternativa correcta. Puedes dejar alternativas vacías.
                </p>
              </div>
              <button
                type="submit"
                disabled={guardando}
                className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {guardando ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                Guardar pregunta
              </button>
            </form>
          )}

          <div className="space-y-3">
            <h3 className="text-lg font-bold">
              Preguntas agregadas ({preguntas.length})
            </h3>

            {preguntas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-7 text-center text-sm text-slate-500">
                Todavía no agregas preguntas.
              </div>
            ) : preguntas.map((item, indice) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                {preguntaEditando === item.id ? (
                  <form onSubmit={guardarEdicionPregunta} className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-bold">Editar pregunta {indice + 1}</h4>
                      <button
                        type="button"
                        onClick={() => setPreguntaEditando(null)}
                        className="rounded-lg border border-slate-300 p-2"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {evaluacionActiva.estado === 'publicada' && (
                      <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                        Esta evaluación ya está publicada. Solo puedes cambiar la alternativa correcta.
                      </p>
                    )}

                    <div>
                      <label className="mb-2 block text-sm font-semibold">Enunciado</label>
                      <textarea
                        required
                        disabled={evaluacionActiva.estado === 'publicada'}
                        value={textoPreguntaEdicion}
                        onChange={e => setTextoPreguntaEdicion(e.target.value)}
                        rows={3}
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                    <div className="space-y-3">
                      <p className="text-sm font-semibold">Alternativas y respuesta correcta</p>
                      {opcionesEdicion.map((opcion, i) => (
                        <div key={opcion.id || i} className="flex items-center gap-3">
                          <input
                            type="radio"
                            name={`correcta-${item.id}`}
                            checked={correctaEdicion === i}
                            onChange={() => setCorrectaEdicion(i)}
                            className="h-4 w-4 accent-[#1769AA]"
                          />
                          <span className="w-6 text-sm font-bold text-slate-500">
                            {String.fromCharCode(65 + i)}.
                          </span>
                          <input
                            value={opcion.texto}
                            disabled={evaluacionActiva.estado === 'publicada'}
                            onChange={e => actualizarOpcionEdicion(i, e.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={guardando}
                      className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {guardando ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                      Guardar cambios
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#1769AA]">
                          PREGUNTA {indice + 1}
                        </p>
                        <h4 className="mt-2 font-bold">{item.pregunta}</h4>
                      </div>

                      {evaluacionActiva.estado !== 'cerrada' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => iniciarEdicionPregunta(item)}
                            className="rounded-lg border border-blue-200 p-2 text-[#1769AA] hover:bg-blue-50"
                            title="Editar pregunta"
                          >
                            <Pencil size={16} />
                          </button>

                          {evaluacionActiva.estado === 'borrador' && (
                            <button
                              onClick={() => eliminarPregunta(item)}
                              className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                              title="Eliminar pregunta"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 space-y-2">
                      {item.evaluacion_opciones.map((opcion, i) => (
                        <div
                          key={opcion.id}
                          className={`rounded-lg px-3 py-2 text-sm ${
                            opcion.es_correcta
                              ? 'bg-green-50 font-semibold text-green-800'
                              : 'bg-slate-50 text-slate-600'
                          }`}
                        >
                          {String.fromCharCode(65 + i)}. {opcion.texto}
                          {opcion.es_correcta && ' ✓ Respuesta correcta'}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {vista === 'resultados' && evaluacionActiva && (
        <div className="space-y-5">
          <button
            onClick={() => setVista('lista')}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            <ArrowLeft size={17} /> Volver a evaluaciones
          </button>
          <div>
            <h3 className="text-xl font-black">Resultados: {evaluacionActiva.titulo}</h3>
            <p className="mt-1 text-sm text-slate-500">
              Resumen de los intentos registrados.
            </p>
          </div>
          {cargando ? (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500">
              Cargando resultados...
            </p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <Users className="text-[#1769AA]" />
                  <p className="mt-3 text-sm text-slate-500">Intentos realizados</p>
                  <p className="mt-1 text-3xl font-black">{resultados.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <ClipboardCheck className="text-[#1769AA]" />
                  <p className="mt-3 text-sm text-slate-500">Promedio de notas</p>
                  <p className="mt-1 text-3xl font-black">
                    {resultados.length ? promedio.toFixed(1) : '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <CheckCircle className="text-green-600" />
                  <p className="mt-3 text-sm text-slate-500">Aprobados</p>
                  <p className="mt-1 text-3xl font-black">
                    {resultados.length ? `${aprobados}/${resultados.length}` : '—'}
                  </p>
                </div>
              </div>
              {resultados.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Todavía no hay promotores que hayan respondido esta evaluación.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="p-4">Promotor</th>
                        <th className="p-4">Correctas</th>
                        <th className="p-4">Porcentaje</th>
                        <th className="p-4">Nota</th>
                        <th className="p-4">Estado</th>
                        <th className="p-4">Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultados.map(item => {
                        const usuario = perfiles[item.usuario_id]
                        return (
                          <tr key={item.id} className="border-t border-slate-100">
                            <td className="p-4">
                              <p className="font-semibold">{usuario?.nombre || 'Usuario'}</p>
                              <p className="text-xs text-slate-500">{usuario?.email || ''}</p>
                            </td>
                            <td className="p-4">
                              {item.correctas}/{item.total_preguntas}
                            </td>
                            <td className="p-4">{Number(item.porcentaje).toFixed(1)}%</td>
                            <td className="p-4 font-black">{Number(item.nota).toFixed(1)}</td>
                            <td className="p-4">
                              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                item.aprobado
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {item.aprobado ? 'Aprobado' : 'Reprobado'}
                              </span>
                            </td>
                            <td className="whitespace-nowrap p-4 text-slate-500">
                              {new Date(item.realizado_en).toLocaleDateString('es-CL')}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
