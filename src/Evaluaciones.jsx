
import { useEffect, useState } from 'react'
import {
  ClipboardCheck, Clock, CheckCircle2, XCircle, Trophy,
  ArrowLeft, ArrowRight, Send, LoaderCircle, BookOpen,
  RotateCcw, AlertCircle
} from 'lucide-react'
import { supabase } from './supabase'

function obtenerDatos(data) {
  if (Array.isArray(data)) return data[0] ?? {}
  return data ?? {}
}

export default function Evaluaciones() {
  const [evaluaciones, setEvaluaciones] = useState([])
  const [historial, setHistorial] = useState([])
  const [promedio, setPromedio] = useState(null)
  const [evaluacionActual, setEvaluacionActual] = useState(null)
  const [respuestas, setRespuestas] = useState({})
  const [resultado, setResultado] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    cargarDatos()
  }, [])

  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const { data: usuarioData, error: usuarioError } =
        await supabase.auth.getUser()

      if (usuarioError) throw usuarioError

      const usuario = usuarioData?.user
      if (!usuario) throw new Error('Debes iniciar sesión.')

      const { data: lista, error: listaError } =
        await supabase.rpc('listar_evaluaciones')

      if (listaError) throw listaError

      const { data: intentos, error: intentosError } =
        await supabase
          .from('evaluacion_intentos')
          .select('id, evaluacion_id, correctas, total_preguntas, porcentaje, nota, aprobado, realizado_en')
          .eq('usuario_id', usuario.id)
          .order('realizado_en', { ascending: false })

      if (intentosError) throw intentosError

      const listaEvaluaciones = Array.isArray(lista) ? lista : []

      setEvaluaciones(listaEvaluaciones)
      setHistorial(intentos || [])

      if (intentos?.length) {
        const suma = intentos.reduce(
          (total, intento) => total + Number(intento.nota || 0),
          0
        )
        setPromedio((suma / intentos.length).toFixed(1))
      } else {
        setPromedio(null)
      }
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las evaluaciones.')
    } finally {
      setCargando(false)
    }
  }

  async function abrirEvaluacion(id) {
    setCargando(true)
    setError('')
    setResultado(null)
    setRespuestas({})

    try {
      const { data, error: rpcError } = await supabase.rpc(
        'obtener_evaluacion',
        { p_evaluacion_id: id }
      )

      if (rpcError) throw rpcError

      const evaluacion = obtenerDatos(data)

      if (!evaluacion.preguntas || !Array.isArray(evaluacion.preguntas)) {
        throw new Error('La evaluación no tiene un formato válido.')
      }

      setEvaluacionActual(evaluacion)
    } catch (err) {
      setError(err.message || 'No se pudo abrir la evaluación.')
    } finally {
      setCargando(false)
    }
  }

  function seleccionarRespuesta(preguntaId, opcionId) {
    setRespuestas(actuales => ({
      ...actuales,
      [preguntaId]: opcionId
    }))
  }

  async function enviarEvaluacion() {
    if (!evaluacionActual) return

    const preguntas = evaluacionActual.preguntas

    if (preguntas.some(p => !respuestas[p.id])) {
      setError('Debes responder todas las preguntas antes de enviar.')
      return
    }

    const confirmacion = window.confirm(
      '¿Estás seguro de enviar tus respuestas? Solo tienes un intento.'
    )

    if (!confirmacion) return

    setEnviando(true)
    setError('')

    try {
      const respuestasEnviar = preguntas.map(p => ({
        pregunta_id: p.id,
        opcion_id: respuestas[p.id]
      }))

      const { data, error: rpcError } = await supabase.rpc(
        'enviar_evaluacion',
        {
          p_evaluacion_id: evaluacionActual.id,
          p_respuestas: respuestasEnviar
        }
      )

      if (rpcError) throw rpcError

      setResultado(obtenerDatos(data))
      setEvaluacionActual(null)
      setRespuestas({})
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudieron enviar las respuestas.')
    } finally {
      setEnviando(false)
    }
  }

  function volver() {
    setEvaluacionActual(null)
    setResultado(null)
    setRespuestas({})
    setError('')
  }

  function fechaLegible(fecha) {
    if (!fecha) return 'Fecha no disponible'

    return new Date(fecha).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
  }

  if (cargando) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <LoaderCircle className="animate-spin text-blue-600" size={32} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 md:p-10">

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {resultado && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-center">
            {resultado.aprobado ? (
              <CheckCircle2 className="mx-auto text-green-600" size={52} />
            ) : (
              <XCircle className="mx-auto text-red-500" size={52} />
            )}

            <h2 className="mt-4 text-2xl font-bold text-slate-900">
              {resultado.aprobado ? '¡Evaluación aprobada!' : 'Evaluación no aprobada'}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Este es el resultado de tu evaluación.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Nota final</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {Number(resultado.nota).toFixed(1)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Porcentaje</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {Number(resultado.porcentaje).toFixed(1)}%
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Correctas</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {resultado.correctas}/{resultado.total}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Estado</p>
                <p className={`mt-2 font-bold ${resultado.aprobado ? 'text-green-600' : 'text-red-600'}`}>
                  {resultado.aprobado ? 'Aprobado' : 'Reprobado'}
                </p>
              </div>
            </div>

            <button
              onClick={volver}
              className="mt-6 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Volver a evaluaciones
            </button>
          </div>
        </div>
      )}

      {!resultado && evaluacionActual && (
        <div className="space-y-5">
          <button
            onClick={volver}
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft size={18} />
            Volver a evaluaciones
          </button>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
              <ClipboardCheck size={18} />
              {evaluacionActual.marca || 'Evaluación'}
            </div>

            <h2 className="mt-3 text-2xl font-bold text-slate-900">
              {evaluacionActual.titulo}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {evaluacionActual.descripcion}
            </p>

            <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
              <BookOpen size={17} />
              {evaluacionActual.preguntas.length} preguntas
            </div>
          </div>

          {evaluacionActual.preguntas.map((pregunta, index) => (
            <div
              key={pregunta.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                Pregunta {index + 1}
              </p>

              <h3 className="mt-3 font-semibold text-slate-900">
                {pregunta.pregunta}
              </h3>

              <div className="mt-4 space-y-3">
                {pregunta.opciones?.map(opcion => (
                  <label
                    key={opcion.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      respuestas[pregunta.id] === opcion.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={pregunta.id}
                      value={opcion.id}
                      checked={respuestas[pregunta.id] === opcion.id}
                      onChange={() => seleccionarRespuesta(pregunta.id, opcion.id)}
                      className="h-4 w-4 accent-blue-600"
                    />

                    <span className="text-sm text-slate-700">
                      {opcion.texto}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <strong>Importante:</strong> solo tienes un intento para esta evaluación. Revisa tus respuestas antes de enviarlas.
          </div>

          <button
            onClick={enviarEvaluacion}
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {enviando ? (
              <LoaderCircle className="animate-spin" size={19} />
            ) : (
              <Send size={18} />
            )}
            {enviando ? 'Enviando respuestas...' : 'Enviar evaluación'}
          </button>
        </div>
      )}

      {!evaluacionActual && !resultado && (
        <>
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <ClipboardCheck size={25} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Evaluaciones
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Pon a prueba tus conocimientos sobre nuestros productos.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <BookOpen size={18} />
                <span className="text-sm">Disponibles</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {evaluaciones.filter(e => !e.realizada).length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <CheckCircle2 size={18} />
                <span className="text-sm">Completadas</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {historial.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Trophy size={18} />
                <span className="text-sm">Promedio general</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {promedio ?? '—'}
              </p>
            </div>
          </div>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Pruebas disponibles
              </h3>
              <button
                onClick={cargarDatos}
                className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                <RotateCcw size={16} />
                Actualizar
              </button>
            </div>

            {evaluaciones.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <ClipboardCheck className="mx-auto text-slate-300" size={42} />
                <p className="mt-3 font-semibold text-slate-700">
                  No hay evaluaciones publicadas
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Cuando se publiquen nuevas pruebas aparecerán aquí.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {evaluaciones.map(evaluacion => (
                  <div
                    key={evaluacion.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                        {evaluacion.marca || 'General'}
                      </span>

                      {evaluacion.realizada && (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          Completada
                        </span>
                      )}
                    </div>

                    <h4 className="mt-4 text-lg font-bold text-slate-900">
                      {evaluacion.titulo}
                    </h4>

                    <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                      {evaluacion.descripcion || 'Evaluación de conocimientos.'}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="flex items-center gap-2 text-sm text-slate-500">
                        <BookOpen size={16} />
                        {evaluacion.total_preguntas} preguntas
                      </span>

                      <button
                        onClick={() => abrirEvaluacion(evaluacion.id)}
                        disabled={evaluacion.realizada}
                        className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {evaluacion.realizada ? 'Ya realizada' : 'Comenzar'}
                        {!evaluacion.realizada && <ArrowRight size={16} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-4 text-lg font-bold text-slate-900">
              Mi historial
            </h3>

            {historial.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                Todavía no has realizado evaluaciones.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {historial.map((intento, index) => {
                  const evaluacion = evaluaciones.find(
                    e => e.id === intento.evaluacion_id
                  )

                  return (
                    <div
                      key={intento.id}
                      className={`flex items-center justify-between gap-4 p-4 ${
                        index !== 0 ? 'border-t border-slate-100' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {evaluacion?.titulo || 'Evaluación'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {fechaLegible(intento.realizado_en)}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-xl font-bold text-slate-900">
                          {Number(intento.nota).toFixed(1)}
                        </p>
                        <p className={`text-xs font-semibold ${
                          intento.aprobado ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {intento.aprobado ? 'Aprobado' : 'Reprobado'}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
