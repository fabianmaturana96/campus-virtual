
import { useEffect, useState } from 'react'
import {
  Plus, BookOpen, GraduationCap, Pencil, Trash2, Eye,
  EyeOff, Save, X, LoaderCircle, AlertCircle, CheckCircle,
  ArrowLeft, FileText, CalendarDays, Image
} from 'lucide-react'
import { supabase } from './supabase'
import EditorCapacitacion from './EditorCapacitacion'

export default function Capacitaciones({ perfil, modoAdministracion = false }) {
  const [capacitaciones, setCapacitaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [vista, setVista] = useState('lista')
  const [capacitacionSeleccionada, setCapacitacionSeleccionada] = useState(null)

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [marca, setMarca] = useState('TECNO')
  const [portada, setPortada] = useState(null)
  const [contenido, setContenido] = useState('')

  const [seccionId, setSeccionId] = useState(null)
  const [eliminando, setEliminando] = useState(null)

  const BUCKET = 'Campus contenido'

  async function cargarCapacitaciones() {
    setCargando(true)
    setError('')

    try {
      let consulta = supabase
        .from('capacitaciones')
        .select('*')
        .order('orden', { ascending: true })
        .order('creado_en', { ascending: false })

      if (!modoAdministracion) {
        consulta = consulta.eq('estado', 'publicada')
      }

      const { data, error } = await consulta

      if (error) throw error

      const resultados = await Promise.all(
        (data || []).map(async item => {
          let portadaUrl = null

          if (item.portada_path) {
            const { data: urlData } = await supabase.storage
              .from(BUCKET)
              .createSignedUrl(item.portada_path, 3600)

            portadaUrl = urlData?.signedUrl || null
          }

          return { ...item, portadaUrl }
        })
      )

      setCapacitaciones(resultados)
    } catch (err) {
      console.error('Error al cargar capacitaciones:', err)
      setError(err.message || 'No se pudieron cargar las capacitaciones.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarCapacitaciones()
  }, [modoAdministracion])

  function limpiarFormulario() {
    setTitulo('')
    setDescripcion('')
    setMarca('TECNO')
    setPortada(null)
    setContenido('')
    setSeccionId(null)
    setCapacitacionSeleccionada(null)
    setError('')
    setMensaje('')
  }

  function nuevaCapacitacion() {
    limpiarFormulario()
    setVista('editor')
  }

  async function editarCapacitacion(item) {
    setCargando(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('capacitacion_secciones')
        .select('*')
        .eq('capacitacion_id', item.id)
        .order('orden', { ascending: true })
        .limit(1)
        .maybeSingle()

      if (error) throw error

      setCapacitacionSeleccionada(item)
      setTitulo(item.titulo || '')
      setDescripcion(item.descripcion || '')
      setMarca(item.marca || 'TECNO')
      setContenido(typeof data?.contenido === 'string' ? data.contenido : '')
      setSeccionId(data?.id || null)
      setPortada(null)
      setVista('editor')
    } catch (err) {
      console.error('Error al abrir capacitación:', err)
      setError(err.message || 'No se pudo abrir la capacitación.')
    } finally {
      setCargando(false)
    }
  }

  async function guardarCapacitacion(estado) {
    setError('')
    setMensaje('')

    if (!titulo.trim()) {
      setError('Debes ingresar un título para la capacitación.')
      return
    }

    if (!contenido.trim() || contenido === '<p></p>') {
      setError('Debes agregar contenido a la capacitación.')
      return
    }

    setGuardando(true)

    let portadaPath = capacitacionSeleccionada?.portada_path || null
    let nuevaPortadaPath = null

    try {
      const { data: usuarioData, error: usuarioError } =
        await supabase.auth.getUser()

      if (usuarioError || !usuarioData.user) {
        throw new Error('No se pudo identificar al usuario.')
      }

      if (portada) {
        const extension = portada.name.split('.').pop()
        const nombreArchivo =
          `${Date.now()}-${crypto.randomUUID()}.${extension}`

        nuevaPortadaPath = `capacitaciones/${nombreArchivo}`

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(nuevaPortadaPath, portada, {
            contentType: portada.type,
            upsert: false
          })

        if (uploadError) throw uploadError

        portadaPath = nuevaPortadaPath
      }

      const datosCapacitacion = {
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        marca,
        portada_path: portadaPath,
        estado,
        actualizado_en: new Date().toISOString()
      }

      let capacitacionId = capacitacionSeleccionada?.id

      if (capacitacionId) {
        const { error: updateError } = await supabase
          .from('capacitaciones')
          .update(datosCapacitacion)
          .eq('id', capacitacionId)

        if (updateError) throw updateError
      } else {
        const { data: ultimo, error: ordenError } = await supabase
          .from('capacitaciones')
          .select('orden')
          .order('orden', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (ordenError) throw ordenError

        const { data: nueva, error: insertError } = await supabase
          .from('capacitaciones')
          .insert({
            ...datosCapacitacion,
            orden: (ultimo?.orden ?? 0) + 1,
            creado_por: usuarioData.user.id
          })
          .select()
          .single()

        if (insertError) throw insertError

        capacitacionId = nueva.id
      }

      if (seccionId) {
        const { error: seccionError } = await supabase
          .from('capacitacion_secciones')
          .update({
            titulo: titulo.trim(),
            contenido,
            actualizado_en: new Date().toISOString()
          })
          .eq('id', seccionId)

        if (seccionError) throw seccionError
      } else {
        const { error: seccionError } = await supabase
          .from('capacitacion_secciones')
          .insert({
            capacitacion_id: capacitacionId,
            titulo: titulo.trim(),
            contenido,
            orden: 1
          })

        if (seccionError) throw seccionError
      }

      if (
        portada &&
        capacitacionSeleccionada?.portada_path &&
        capacitacionSeleccionada.portada_path !== portadaPath
      ) {
        await supabase.storage
          .from(BUCKET)
          .remove([capacitacionSeleccionada.portada_path])
      }

      setMensaje(
        estado === 'publicada'
          ? 'Capacitación publicada correctamente.'
          : 'Borrador guardado correctamente.'
      )

      limpiarFormulario()
      setVista('lista')
      await cargarCapacitaciones()
    } catch (err) {
      console.error('Error al guardar capacitación:', err)

      if (nuevaPortadaPath) {
        await supabase.storage.from(BUCKET).remove([nuevaPortadaPath])
      }

      setError(err.message || 'No se pudo guardar la capacitación.')
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarEstado(item) {
    const nuevoEstado =
      item.estado === 'publicada' ? 'borrador' : 'publicada'

    setError('')
    setMensaje('')

    const { error } = await supabase
      .from('capacitaciones')
      .update({
        estado: nuevoEstado,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', item.id)

    if (error) {
      setError(error.message)
      return
    }

    setMensaje(
      nuevoEstado === 'publicada'
        ? 'Capacitación publicada.'
        : 'Capacitación retirada de la vista de promotores.'
    )

    await cargarCapacitaciones()
  }

  async function eliminarCapacitacion(item) {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar "${item.titulo}"?\n\nEsta acción no se puede deshacer.`
    )

    if (!confirmar) return

    setEliminando(item.id)
    setError('')
    setMensaje('')

    try {
      const { error: seccionesError } = await supabase
        .from('capacitacion_secciones')
        .delete()
        .eq('capacitacion_id', item.id)

      if (seccionesError) throw seccionesError

      const { error: capacitacionError } = await supabase
        .from('capacitaciones')
        .delete()
        .eq('id', item.id)

      if (capacitacionError) throw capacitacionError

      if (item.portada_path) {
        await supabase.storage
          .from(BUCKET)
          .remove([item.portada_path])
      }

      setMensaje('Capacitación eliminada correctamente.')
      await cargarCapacitaciones()
    } catch (err) {
      console.error('Error al eliminar capacitación:', err)
      setError(err.message || 'No se pudo eliminar la capacitación.')
    } finally {
      setEliminando(null)
    }
  }

  async function abrirCapacitacion(item) {
    setCargando(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('capacitacion_secciones')
        .select('*')
        .eq('capacitacion_id', item.id)
        .order('orden', { ascending: true })

      if (error) throw error

      setCapacitacionSeleccionada({
        ...item,
        secciones: data || []
      })

      setVista('detalle')
    } catch (err) {
      setError(err.message || 'No se pudo abrir la capacitación.')
    } finally {
      setCargando(false)
    }
  }

  function volverLista() {
    limpiarFormulario()
    setVista('lista')
  }

  if (vista === 'editor' && modoAdministracion) {
    return (
      <div className="space-y-6">
        <button
          onClick={volverLista}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#1769AA]"
        >
          <ArrowLeft size={17} />
          Volver a capacitaciones
        </button>

        <div>
          <h3 className="text-2xl font-black">
            {capacitacionSeleccionada ? 'Editar capacitación' : 'Nueva capacitación'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Completa los datos y desarrolla el contenido del módulo.
          </p>
        </div>

        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div>
            <label className="mb-2 block text-sm font-semibold">Título</label>
            <input
              value={titulo}
              onChange={e => setTitulo(e.target.value)}
              placeholder="Ej. Técnicas de venta TECNO"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Descripción</label>
            <textarea
              value={descripcion}
              onChange={e => setDescripcion(e.target.value)}
              rows={3}
              placeholder="Describe brevemente esta capacitación..."
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Marca</label>
            <select
              value={marca}
              onChange={e => setMarca(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
            >
              <option value="TECNO">TECNO</option>
              <option value="XIAOMI">XIAOMI</option>
              <option value="SHARP">SHARP</option>
              <option value="GENERAL">General</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Imagen de portada
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-[#1769AA]">
              <Image size={30} className="text-[#1769AA]" />
              <span className="mt-2 text-sm font-semibold">
                Seleccionar imagen
              </span>
              <span className="mt-1 text-xs text-slate-500">
                PNG, JPG o WEBP
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={e => setPortada(e.target.files?.[0] || null)}
              />
            </label>

            {portada && (
              <p className="mt-2 text-sm text-[#1769AA]">{portada.name}</p>
            )}

            {!portada && capacitacionSeleccionada?.portadaUrl && (
              <img
                src={capacitacionSeleccionada.portadaUrl}
                alt="Portada actual"
                className="mt-3 h-32 rounded-xl object-cover"
              />
            )}
          </div>

          <div>
            <label className="mb-3 block text-sm font-semibold">
              Contenido de la capacitación
            </label>
            <EditorCapacitacion
              contenidoInicial={contenido}
              onChange={setContenido}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              onClick={() => guardarCapacitacion('borrador')}
              disabled={guardando}
              className="flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <Save size={17} />
              Guardar borrador
            </button>

            <button
              onClick={() => guardarCapacitacion('publicada')}
              disabled={guardando}
              className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white hover:bg-[#12558a] disabled:opacity-50"
            >
              {guardando ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <CheckCircle size={17} />
              )}
              {guardando ? 'Guardando...' : 'Publicar capacitación'}
            </button>

            <button
              onClick={volverLista}
              disabled={guardando}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (vista === 'detalle' && capacitacionSeleccionada) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => setVista('lista')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#1769AA]"
        >
          <ArrowLeft size={17} />
          Volver a capacitaciones
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {capacitacionSeleccionada.portadaUrl && (
            <img
              src={capacitacionSeleccionada.portadaUrl}
              alt={capacitacionSeleccionada.titulo}
              className="h-56 w-full bg-slate-100 object-cover"
            />
          )}

          <div className="p-5 md:p-8">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1769AA]">
              {capacitacionSeleccionada.marca}
            </span>

            <h2 className="mt-4 text-3xl font-black">
              {capacitacionSeleccionada.titulo}
            </h2>

            {capacitacionSeleccionada.descripcion && (
              <p className="mt-3 text-slate-600">
                {capacitacionSeleccionada.descripcion}
              </p>
            )}

            <div className="mt-8 space-y-8">
              {capacitacionSeleccionada.secciones?.map(seccion => (
                <section key={seccion.id}>
                  <h3 className="mb-4 text-xl font-bold">
                    {seccion.titulo}
                  </h3>

                  <div
                    className="editor-contenido prose prose-slate max-w-none"
                    dangerouslySetInnerHTML={{
                      __html: seccion.contenido || ''
                    }}
                  />
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {!modoAdministracion && (
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1769AA]/10 text-[#1769AA]">
              <GraduationCap size={27} />
            </div>
            <div>
              <h2 className="text-2xl font-black">Capacitaciones</h2>
              <p className="text-sm text-slate-500">
                Aprende y fortalece tus conocimientos.
              </p>
            </div>
          </div>
        </div>
      )}

      {modoAdministracion && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            Administra los módulos de formación de Campus Virtual.
          </p>

          <button
            onClick={nuevaCapacitacion}
            className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white hover:bg-[#12558a]"
          >
            <Plus size={18} />
            Crear capacitación
          </button>
        </div>
      )}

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

      {cargando ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <LoaderCircle size={30} className="mx-auto animate-spin text-[#1769AA]" />
          <p className="mt-3 text-sm text-slate-500">
            Cargando capacitaciones...
          </p>
        </div>
      ) : capacitaciones.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <BookOpen size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-bold">
            {modoAdministracion
              ? 'Todavía no hay capacitaciones'
              : 'No hay capacitaciones publicadas'}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {modoAdministracion
              ? 'Crea tu primer módulo de formación para comenzar.'
              : 'Cuando se publiquen nuevos módulos aparecerán aquí.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {capacitaciones.map(item => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              {item.portadaUrl ? (
                <img
                  src={item.portadaUrl}
                  alt={item.titulo}
                  className="h-44 w-full bg-slate-100 object-cover"
                />
              ) : (
                <div className="flex h-36 items-center justify-center bg-slate-100 text-[#1769AA]">
                  <GraduationCap size={48} />
                </div>
              )}

              <div className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1769AA]">
                    {item.marca}
                  </span>

                  {modoAdministracion && (
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.estado === 'publicada'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {item.estado === 'publicada' ? 'Publicada' : 'Borrador'}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold">{item.titulo}</h3>

                {item.descripcion && (
                  <p className="text-sm leading-6 text-slate-500">
                    {item.descripcion}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {modoAdministracion ? (
                    <>
                      <button
                        onClick={() => editarCapacitacion(item)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Pencil size={14} />
                        Editar
                      </button>

                      <button
                        onClick={() => cambiarEstado(item)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50"
                      >
                        {item.estado === 'publicada'
                          ? <><EyeOff size={14} /> Despublicar</>
                          : <><Eye size={14} /> Publicar</>}
                      </button>

                      <button
                        onClick={() => eliminarCapacitacion(item)}
                        disabled={eliminando === item.id}
                        className="ml-auto flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {eliminando === item.id
                          ? <LoaderCircle size={14} className="animate-spin" />
                          : <Trash2 size={14} />}
                        Eliminar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => abrirCapacitacion(item)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-4 py-3 text-sm font-semibold text-white hover:bg-[#12558a]"
                    >
                      <BookOpen size={17} />
                      Comenzar capacitación
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
