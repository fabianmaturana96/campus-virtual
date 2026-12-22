
import { useEffect, useState } from 'react'
import {
  Trophy,
  Target,
  ClipboardCheck,
  Clock,
  TrendingUp,
  ArrowLeft,
  Medal,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  RefreshCw,
  Users
} from 'lucide-react'
import { supabase } from './supabase'

const MARCAS = ['TECNO', 'XIAOMI', 'SHARP']

function formatoFecha(fecha) {
  if (!fecha) return 'Sin fecha'

  return new Date(fecha).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

function Estadistica({ icon: Icon, titulo, valor, detalle }) {
  return (
    <div className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">{titulo}</p>
        <Icon size={21} className="text-[#1769AA]" />
      </div>
      <p className="mt-3 text-3xl font-black">{valor}</p>
      {detalle && <p className="mt-1 text-xs text-slate-500">{detalle}</p>}
    </div>
  )
}

function EstadoCarga() {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl bg-[#D5E0EC] p-10 text-sm">
      <LoaderCircle className="animate-spin text-[#1769AA]" />
      Cargando rendimiento...
    </div>
  )
}

function ErrorCarga({ mensaje, reintentar }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      <p>No se pudo cargar la información: {mensaje}</p>
      <button
        onClick={reintentar}
        className="mt-4 flex items-center gap-2 font-bold text-red-800"
      >
        <RefreshCw size={16} /> Intentar nuevamente
      </button>
    </div>
  )
}

function TarjetaRendimiento({ datos, titulo = 'Rendimiento' }) {
  if (!datos) return null

  const promedio = Number(datos.promedio || 0)
  const rendidas = Number(datos.evaluaciones_rendidas || 0)
  const disponibles = Number(datos.evaluaciones_disponibles || 0)
  const pendientes = Number(datos.evaluaciones_pendientes || 0)
  const aprobadas = Number(datos.aprobadas || 0)

  const avance = disponibles > 0
    ? Math.round((rendidas / disponibles) * 100)
    : 0

  return (
    <div className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold">{titulo}</h3>
        <span className="rounded-full bg-[#1769AA]/10 px-3 py-1 text-xs font-bold text-[#1769AA]">
          {datos.posicion ? `Puesto #${datos.posicion}` : 'Sin posición'}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-500">Promedio</p>
          <p className="mt-1 text-3xl font-black">{promedio.toFixed(1)}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Aprobadas</p>
          <p className="mt-1 text-3xl font-black">{aprobadas}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Rendidas</p>
          <p className="mt-1 text-xl font-bold">{rendidas}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Pendientes</p>
          <p className="mt-1 text-xl font-bold">{pendientes}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs text-slate-500">
          <span>Avance de evaluaciones</span>
          <span>{avance}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-300">
          <div
            className="h-full rounded-full bg-[#1769AA] transition-all"
            style={{ width: `${avance}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {rendidas} de {disponibles} evaluaciones publicadas
        </p>
      </div>
    </div>
  )
}

function RendimientoPromotor({ datos }) {
  const general = datos?.general
  const marcas = datos?.marcas || []

  return (
    <div className="space-y-7">
      <section>
        <h2 className="text-3xl font-black">Mi rendimiento</h2>
        <p className="mt-2 text-sm text-slate-600">
          Revisa tus resultados y tu avance en Campus Virtual.
        </p>
      </section>

      {general && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Estadistica
            icon={Trophy}
            titulo="Posición general"
            valor={general.posicion ? `#${general.posicion}` : '—'}
            detalle="Ranking de promotores"
          />
          <Estadistica
            icon={TrendingUp}
            titulo="Promedio general"
            valor={`${Number(general.promedio || 0).toFixed(1)}%`}
            detalle="Porcentaje de aciertos"
          />
          <Estadistica
            icon={ClipboardCheck}
            titulo="Evaluaciones rendidas"
            valor={general.evaluaciones_rendidas}
            detalle="Pruebas completadas"
          />
          <Estadistica
            icon={Clock}
            titulo="Pendientes"
            valor={general.evaluaciones_pendientes}
            detalle="Evaluaciones por realizar"
          />
        </div>
      )}

      <section>
        <div className="mb-5">
          <h3 className="text-xl font-bold">Rendimiento por marca</h3>
          <p className="mt-1 text-sm text-slate-600">
            Tu avance y posición en cada marca.
          </p>
        </div>

        {marcas.length === 0 ? (
          <div className="rounded-2xl bg-[#D5E0EC] p-6 text-sm text-slate-600">
            Todavía no hay evaluaciones publicadas.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {marcas.map(marca => (
              <TarjetaRendimiento
                key={marca.marca}
                datos={marca}
                titulo={marca.marca}
              />
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900">
        <p className="font-bold">¡Sigue avanzando!</p>
        <p className="mt-1">
          Completa tus evaluaciones publicadas para mejorar tu rendimiento y avanzar en el ranking.
        </p>
      </div>
    </div>
  )
}

function RankingAdministrador({ datos, abrirDetalle }) {
  const [filtro, setFiltro] = useState('GENERAL')

  const filas = filtro === 'GENERAL'
    ? datos.general || []
    : datos.marcas?.[filtro] || []

  return (
    <div className="space-y-7">
      <section>
        <h2 className="text-3xl font-black">Ranking de rendimiento</h2>
        <p className="mt-2 text-sm text-slate-600">
          Consulta el desempeño de los promotores activos.
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        {['GENERAL', ...MARCAS].map(marca => (
          <button
            key={marca}
            onClick={() => setFiltro(marca)}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              filtro === marca
                ? 'bg-[#10243B] text-white'
                : 'border border-[#10243B]/10 bg-[#D5E0EC] text-slate-600 hover:bg-white'
            }`}
          >
            {marca === 'GENERAL' ? 'Ranking general' : marca}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC]">
        <div className="flex items-center gap-3 border-b border-[#10243B]/10 p-5">
          <Trophy className="text-[#1769AA]" />
          <div>
            <h3 className="font-bold">
              {filtro === 'GENERAL' ? 'Ranking general' : `Ranking ${filtro}`}
            </h3>
            <p className="text-xs text-slate-500">
              {filas.length} promotores activos
            </p>
          </div>
        </div>

        {filas.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No hay promotores para mostrar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#10243B]/5 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-4">Posición</th>
                  <th className="px-5 py-4">Promotor</th>
                  <th className="px-5 py-4">Promedio</th>
                  <th className="px-5 py-4">Rendidas</th>
                  <th className="px-5 py-4">Aprobadas</th>
                  <th className="px-5 py-4">Pendientes</th>
                  <th className="px-5 py-4">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((persona, indice) => (
                  <tr
                    key={persona.usuario_id}
                    className="border-t border-[#10243B]/10"
                  >
                    <td className="px-5 py-4 font-black">
                      {persona.posicion === 1 ? (
                        <span className="flex items-center gap-2">
                          <Medal size={19} className="text-amber-500" />
                          #{persona.posicion}
                        </span>
                      ) : (
                        `#${persona.posicion}`
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold">{persona.nombre || 'Sin nombre'}</p>
                      <p className="text-xs text-slate-500">{persona.email}</p>
                    </td>
                    <td className="px-5 py-4 font-bold">
                      {Number(persona.promedio || 0).toFixed(1)}%
                    </td>
                    <td className="px-5 py-4">{persona.evaluaciones_rendidas}</td>
                    <td className="px-5 py-4">{persona.aprobadas}</td>
                    <td className="px-5 py-4">{persona.evaluaciones_pendientes}</td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => abrirDetalle(persona.usuario_id)}
                        className="rounded-lg bg-[#1769AA] px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        Ver ficha
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function DetallePromotor({ detalle, volver }) {
  const promotor = detalle?.promotor
  const evaluaciones = detalle?.evaluaciones || []

  return (
    <div className="space-y-6">
      <button
        onClick={volver}
        className="flex items-center gap-2 text-sm font-bold text-[#1769AA] hover:underline"
      >
        <ArrowLeft size={17} /> Volver al ranking
      </button>

      <section>
        <h2 className="text-3xl font-black">
          {promotor?.nombre || 'Promotor'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{promotor?.email}</p>
        <span className="mt-3 inline-block rounded-full bg-[#1769AA]/10 px-3 py-1 text-xs font-bold text-[#1769AA]">
          {promotor?.estado}
        </span>
      </section>

      <div className="grid gap-5">
        {evaluaciones.length === 0 ? (
          <div className="rounded-2xl bg-[#D5E0EC] p-8 text-center">
            <ClipboardCheck size={35} className="mx-auto text-slate-400" />
            <p className="mt-3 font-bold">Sin evaluaciones rendidas</p>
            <p className="mt-1 text-sm text-slate-500">
              Este promotor todavía no tiene intentos registrados.
            </p>
          </div>
        ) : (
          evaluaciones.map(evaluacion => (
            <article
              key={evaluacion.evaluacion_id}
              className="overflow-hidden rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#10243B]/10 p-5">
                <div>
                  <span className="text-xs font-bold text-[#1769AA]">
                    {evaluacion.marca}
                  </span>
                  <h3 className="mt-1 text-lg font-black">{evaluacion.titulo}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Realizada el {formatoFecha(evaluacion.realizado_en)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-black">
                    {Number(evaluacion.nota || 0).toFixed(1)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {Number(evaluacion.porcentaje || 0).toFixed(1)}% de aciertos
                  </p>
                  <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                    evaluacion.aprobado
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {evaluacion.aprobado ? 'Aprobada' : 'Reprobada'}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <p className="mb-4 text-sm font-bold">
                  Revisión de respuestas
                </p>

                <div className="space-y-4">
                  {(evaluacion.preguntas || []).map((pregunta, indice) => {
                    const correcta = pregunta.es_correcta === true

                    return (
                      <div
                        key={pregunta.pregunta_id}
                        className="rounded-xl border border-[#10243B]/10 bg-white/60 p-4"
                      >
                        <div className="flex items-start gap-3">
                          {correcta ? (
                            <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-green-600" />
                          ) : (
                            <XCircle size={19} className="mt-0.5 shrink-0 text-red-600" />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold">
                              {indice + 1}. {pregunta.pregunta}
                            </p>
                            <p className="mt-2 text-sm text-slate-600">
                              <span className="font-semibold">Respuesta seleccionada: </span>
                              {pregunta.respuesta_seleccionada || 'Sin respuesta registrada'}
                            </p>
                            {!correcta && (
                              <p className="mt-1 text-sm text-green-700">
                                <span className="font-semibold">Respuesta correcta: </span>
                                {pregunta.respuesta_correcta || 'No disponible'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}

function Rendimiento({ perfil }) {
  const [datos, setDatos] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [error, setError] = useState('')

  const esAdmin = perfil?.rol === 'administrador'

  async function cargarRendimiento() {
    setCargando(true)
    setError('')
    setDetalle(null)

    const funcion = esAdmin
      ? 'obtener_ranking_administrador'
      : 'obtener_mi_rendimiento'

    const { data, error } = await supabase.rpc(funcion)

    if (error) {
      console.error('Error al cargar rendimiento:', error)
      setError(error.message)
      setCargando(false)
      return
    }

    setDatos(data)
    setCargando(false)
  }

  async function cargarDetalle(usuarioId) {
    setCargandoDetalle(true)
    setError('')
    setDetalle(null)

    const { data, error } = await supabase.rpc(
      'obtener_detalle_promotor',
      { p_usuario_id: usuarioId }
    )

    if (error) {
      console.error('Error al cargar detalle:', error)
      setError(error.message)
    } else {
      setDetalle(data)
    }

    setCargandoDetalle(false)
  }

  useEffect(() => {
    cargarRendimiento()
  }, [perfil?.rol])

  if (cargando) {
    return <div className="mx-auto max-w-7xl p-4 md:p-10"><EstadoCarga /></div>
  }

  if (error && !detalle) {
    return (
      <div className="mx-auto max-w-7xl p-4 md:p-10">
        <ErrorCarga mensaje={error} reintentar={cargarRendimiento} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
      {esAdmin ? (
        detalle ? (
          <DetallePromotor
            detalle={detalle}
            volver={() => setDetalle(null)}
          />
        ) : cargandoDetalle ? (
          <EstadoCarga />
        ) : (
          <RankingAdministrador
            datos={datos || {}}
            abrirDetalle={cargarDetalle}
          />
        )
      ) : (
        <RendimientoPromotor datos={datos || {}} />
      )}

      {error && detalle && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export default Rendimiento
