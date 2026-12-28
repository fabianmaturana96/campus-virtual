
import { useEffect, useState } from 'react'
import {
  Users, GraduationCap, Smartphone, ClipboardCheck, BookOpen,
  ArrowLeft, RefreshCw, UserRound, Upload, FileText, Image,
  Download, LoaderCircle, CheckCircle, AlertCircle, Pencil,
  Trash2, ArrowUp, ArrowDown, Save, X, Power, RotateCcw
} from 'lucide-react'
import { supabase } from './supabase'
import AdminEvaluaciones from './AdminEvaluaciones'
import Capacitaciones from './Capacitaciones'

const BUCKET = 'Campus contenido'

export default function Admin({ perfil }) {
  const [seccionActiva, setSeccionActiva] = useState(null)
  const [promotores, setPromotores] = useState([])
  const [contenidos, setContenidos] = useState([])
  const [cargando, setCargando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [eliminando, setEliminando] = useState(null)
  const [ordenando, setOrdenando] = useState(false)

  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [marca, setMarca] = useState('TECNO')
  const [categoria, setCategoria] = useState('')
  const [archivo, setArchivo] = useState(null)

  const [filtroMarca, setFiltroMarca] = useState('TODAS')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [editando, setEditando] = useState(null)
  const [tituloEdicion, setTituloEdicion] = useState('')
  const [descripcionEdicion, setDescripcionEdicion] = useState('')

  const esProducto = seccionActiva === 'Productos'
  const esBiblioteca = seccionActiva === 'Biblioteca'

  const secciones = [
    { icon: Users, titulo: 'Promotores', descripcion: 'Gestionar cuentas, accesos y estados de los usuarios.' },
    { icon: GraduationCap, titulo: 'Capacitaciones', descripcion: 'Crear y administrar módulos de formación.' },
    { icon: Smartphone, titulo: 'Productos', descripcion: 'Administrar fichas técnicas y catálogos.' },
    { icon: ClipboardCheck, titulo: 'Evaluaciones', descripcion: 'Crear pruebas y revisar resultados.' },
    { icon: BookOpen, titulo: 'Biblioteca', descripcion: 'Organizar videos, documentos e imágenes.' }
  ]

  async function cargarPromotores() {
    setCargando(true)
    setError('')

    const { data, error } = await supabase
      .from('profiles')
      .select('id, nombre, email, rol, estado')
      .order('nombre', { ascending: true })

    if (error) {
      setError(error.message)
      setPromotores([])
    } else {
      setPromotores(data || [])
    }

    setCargando(false)
  }

  async function cambiarEstadoPromotor(usuario) {
    if (usuario.rol !== 'promotor') return

    const nuevoEstado = usuario.estado === 'activo'
      ? 'suspendido'
      : 'activo'

    const accion = nuevoEstado === 'suspendido'
      ? 'suspender'
      : 'reactivar'

    const confirmar = window.confirm(
      `¿Seguro que quieres ${accion} a ${usuario.nombre || usuario.email}?`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')
    setEliminando(usuario.id)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ estado: nuevoEstado })
        .eq('id', usuario.id)
        .eq('rol', 'promotor')
        .select('id')

      if (error) throw error

      if (!data || data.length === 0) {
        throw new Error('No se pudo actualizar el usuario. Comprueba los permisos de administrador.')
      }

      setMensaje(
        nuevoEstado === 'suspendido'
          ? 'Promotor suspendido correctamente.'
          : 'Promotor reactivado correctamente.'
      )

      await cargarPromotores()
    } catch (err) {
      console.error('Error al cambiar estado:', err)
      setError(err.message || 'No se pudo cambiar el estado del promotor.')
    } finally {
      setEliminando(null)
    }
  }

  async function cargarContenidos() {
    setCargando(true)
    setError('')

    const tipo = esProducto ? 'producto' : 'documento'

    const { data, error } = await supabase
      .from('campus_contenido')
      .select('*')
      .eq('tipo', tipo)
      .order('marca', { ascending: true })
      .order('orden', { ascending: true })
      .order('creado_en', { ascending: false })

    if (error) {
      setError(error.message)
      setContenidos([])
      setCargando(false)
      return
    }

    const contenidosConUrl = await Promise.all(
      (data || []).map(async item => {
        const { data: urlData } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(item.archivo_path, 3600)

        return { ...item, url: urlData?.signedUrl || null }
      })
    )

    setContenidos(contenidosConUrl)
    setCargando(false)
  }

  useEffect(() => {
    if (seccionActiva === 'Promotores') cargarPromotores()

    if (seccionActiva === 'Productos' || seccionActiva === 'Biblioteca') {
      cargarContenidos()
    }
  }, [seccionActiva])

  async function subirContenido(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (!archivo) {
      setError('Selecciona un archivo antes de continuar.')
      return
    }

    if (!titulo.trim()) {
      setError('Escribe un título para el contenido.')
      return
    }

    const tipo = esProducto ? 'producto' : 'documento'
    const esImagen = archivo.type.startsWith('image/')
    const esVideo = archivo.type.startsWith('video/')
    const esPdf = archivo.type === 'application/pdf'

    if (esProducto && !esImagen) {
      setError('En Productos solamente puedes subir imágenes.')
      return
    }

    if (esBiblioteca && !esImagen && !esVideo && !esPdf) {
      setError('Biblioteca admite imágenes, videos y archivos PDF.')
      return
    }

    if (esBiblioteca && esVideo && !['video/mp4', 'video/webm', 'video/quicktime'].includes(archivo.type)) {
      setError('Formato de video no compatible. Utiliza MP4, WebM o MOV.')
      return
    }

    setSubiendo(true)

    let ruta = null

    try {
      const { data: usuarioData, error: usuarioError } = await supabase.auth.getUser()

      if (usuarioError || !usuarioData.user) {
        throw new Error('No se pudo identificar al usuario.')
      }

      const { data: ultimoContenido, error: ordenError } = await supabase
        .from('campus_contenido')
        .select('orden')
        .eq('marca', marca)
        .eq('tipo', tipo)
        .order('orden', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (ordenError) throw ordenError

      const nuevoOrden = (ultimoContenido?.orden ?? 0) + 1
      const extension = archivo.name.split('.').pop()
      const nombreArchivo = `${crypto.randomUUID()}.${extension}`

      const carpeta = esProducto ? 'productos' : 'biblioteca'
      ruta = `${marca.toLowerCase()}/${carpeta}/${nombreArchivo}`

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(ruta, archivo, {
          contentType: archivo.type,
          upsert: false
        })

      if (uploadError) throw uploadError

      const { error: registroError } = await supabase
        .from('campus_contenido')
        .insert({
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          marca,
          tipo,
          categoria: categoria.trim() || null,
          archivo_path: ruta,
          archivo_nombre: archivo.name,
          archivo_tipo: archivo.type,
          creado_por: usuarioData.user.id,
          orden: nuevoOrden
        })

      if (registroError) {
        await supabase.storage.from(BUCKET).remove([ruta])
        throw registroError
      }

      setTitulo('')
      setDescripcion('')
      setCategoria('')
      setArchivo(null)

      const input = document.getElementById('archivo-contenido')
      if (input) input.value = ''

      setMensaje('Contenido subido correctamente.')
      await cargarContenidos()
    } catch (err) {
      console.error('Error al subir contenido:', err)
      if (ruta) {
        await supabase.storage.from(BUCKET).remove([ruta])
      }
      setError(err.message || 'No se pudo subir el contenido.')
    } finally {
      setSubiendo(false)
    }
  }

  function iniciarEdicion(item) {
    setEditando(item.id)
    setTituloEdicion(item.titulo || '')
    setDescripcionEdicion(item.descripcion || '')
    setError('')
    setMensaje('')
  }

  async function guardarEdicion(id) {
    setError('')
    setMensaje('')

    if (!tituloEdicion.trim()) {
      setError('El título no puede estar vacío.')
      return
    }

    setGuardandoEdicion(true)

    const { error } = await supabase
      .from('campus_contenido')
      .update({
        titulo: tituloEdicion.trim(),
        descripcion: descripcionEdicion.trim()
      })
      .eq('id', id)

    setGuardandoEdicion(false)

    if (error) {
      setError(`No se pudo guardar la edición: ${error.message}`)
      return
    }

    setEditando(null)
    setMensaje('Cambios guardados correctamente.')
    await cargarContenidos()
  }

  async function eliminarContenido(item) {
    const confirmar = window.confirm(
      `¿Seguro que quieres eliminar "${item.titulo}"?\n\nTambién se eliminará el archivo almacenado.`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')
    setEliminando(item.id)

    try {
      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove([item.archivo_path])

      if (storageError) throw storageError

      const { error: registroError } = await supabase
        .from('campus_contenido')
        .delete()
        .eq('id', item.id)

      if (registroError) {
        throw new Error(`El archivo se eliminó, pero no el registro: ${registroError.message}`)
      }

      if (editando === item.id) setEditando(null)

      setMensaje('Contenido eliminado correctamente.')
      await cargarContenidos()
    } catch (err) {
      console.error('Error al eliminar contenido:', err)
      setError(err.message || 'No se pudo eliminar el contenido.')
      await cargarContenidos()
    } finally {
      setEliminando(null)
    }
  }

  async function moverContenido(item, direccion) {
    if (ordenando) return

    const listaMarca = contenidos
      .filter(contenido => contenido.marca === item.marca)
      .sort((a, b) => (a.orden || 0) - (b.orden || 0))

    const posicion = listaMarca.findIndex(contenido => contenido.id === item.id)
    const nuevaPosicion = posicion + direccion

    if (nuevaPosicion < 0 || nuevaPosicion >= listaMarca.length) return

    const vecino = listaMarca[nuevaPosicion]

    setError('')
    setMensaje('')
    setOrdenando(true)

    try {
      const temporal = Math.max(...listaMarca.map(x => x.orden || 0)) + 1000

      const { error: primeroError } = await supabase
        .from('campus_contenido')
        .update({ orden: temporal })
        .eq('id', item.id)

      if (primeroError) throw primeroError

      const { error: segundoError } = await supabase
        .from('campus_contenido')
        .update({ orden: item.orden })
        .eq('id', vecino.id)

      if (segundoError) throw segundoError

      const { error: terceroError } = await supabase
        .from('campus_contenido')
        .update({ orden: vecino.orden })
        .eq('id', item.id)

      if (terceroError) throw terceroError

      setMensaje('Orden actualizado.')
      await cargarContenidos()
    } catch (err) {
      console.error('Error al cambiar el orden:', err)
      setError(err.message || 'No se pudo cambiar el orden.')
      await cargarContenidos()
    } finally {
      setOrdenando(false)
    }
  }

  const seccion = secciones.find(item => item.titulo === seccionActiva)

  if (seccionActiva) {
    const Icon = seccion.icon

    const contenidosFiltrados = contenidos.filter(
      item => filtroMarca === 'TODAS' || item.marca === filtroMarca
    )

    const promotoresFiltrados = promotores.filter(usuario => {
      if (usuario.rol !== 'promotor') return false

      if (filtroEstado === 'ACTIVOS') return usuario.estado === 'activo'
      if (filtroEstado === 'SUSPENDIDOS') return usuario.estado === 'suspendido'

      return true
    })

    return (
      <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
        <button
          onClick={() => {
            setSeccionActiva(null)
            setError('')
            setMensaje('')
            setEditando(null)
          }}
          className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100"
        >
          <ArrowLeft size={18} />
          Volver a Administración
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#1769AA]/10 text-[#1769AA]">
              <Icon size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-black">{seccionActiva}</h2>
              <p className="mt-1 text-sm text-slate-600">{seccion.descripcion}</p>
            </div>
          </div>

          {(seccionActiva === 'Promotores' || esProducto || esBiblioteca) && (
            <button
              onClick={seccionActiva === 'Promotores' ? cargarPromotores : cargarContenidos}
              disabled={cargando}
              className="flex items-center gap-2 rounded-xl bg-[#1769AA] px-4 py-2 text-sm font-semibold text-white hover:bg-[#12558a] disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Actualizar
            </button>
          )}
        </div>

        {seccionActiva === 'Promotores' ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Usuarios registrados</p>
                <p className="mt-2 text-3xl font-black">{promotores.length}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Promotores activos</p>
                <p className="mt-2 text-3xl font-black text-green-600">
                  {promotores.filter(usuario => usuario.rol === 'promotor' && usuario.estado === 'activo').length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Promotores suspendidos</p>
                <p className="mt-2 text-3xl font-black text-red-600">
                  {promotores.filter(usuario => usuario.rol === 'promotor' && usuario.estado === 'suspendido').length}
                </p>
              </div>
            </div>

            {mensaje && (
              <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                <CheckCircle size={18} />
                {mensaje}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Usuarios registrados</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Administra el acceso de los promotores.
                </p>
              </div>

              <select
                value={filtroEstado}
                onChange={e => setFiltroEstado(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold"
              >
                <option value="TODOS">Todos los promotores</option>
                <option value="ACTIVOS">Solo activos</option>
                <option value="SUSPENDIDOS">Solo suspendidos</option>
              </select>
            </div>

            {cargando && (
              <div className="rounded-xl bg-slate-100 p-5 text-sm">
                Cargando usuarios...
              </div>
            )}

            {!cargando && !error && promotoresFiltrados.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <UserRound className="mx-auto text-slate-400" size={36} />
                <h3 className="mt-3 font-bold">No hay promotores en esta categoría</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Prueba seleccionando otro filtro.
                </p>
              </div>
            )}

            {!cargando && !error && promotoresFiltrados.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-4">Nombre</th>
                      <th className="p-4">Correo</th>
                      <th className="p-4">Estado</th>
                      <th className="p-4">Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {promotoresFiltrados.map(usuario => (
                      <tr key={usuario.id} className="border-t border-slate-100">
                        <td className="p-4 font-semibold">
                          {usuario.nombre || 'Sin nombre'}
                        </td>

                        <td className="p-4">
                          {usuario.email || 'Sin correo'}
                        </td>

                        <td className="p-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            usuario.estado === 'activo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {usuario.estado || 'Sin estado'}
                          </span>
                        </td>

                        <td className="p-4">
                          <button
                            onClick={() => cambiarEstadoPromotor(usuario)}
                            disabled={eliminando === usuario.id}
                            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                              usuario.estado === 'activo'
                                ? 'border border-red-200 text-red-600 hover:bg-red-50'
                                : 'border border-green-200 text-green-700 hover:bg-green-50'
                            }`}
                          >
                            {eliminando === usuario.id ? (
                              <LoaderCircle size={15} className="animate-spin" />
                            ) : usuario.estado === 'activo' ? (
                              <Power size={15} />
                            ) : (
                              <RotateCcw size={15} />
                            )}

                            {usuario.estado === 'activo' ? 'Suspender' : 'Reactivar'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Suspender conserva el perfil y el historial del promotor. Reactivar devuelve su estado a activo.
            </p>
          </div>
        ) : esProducto || esBiblioteca ? (
          <div className="space-y-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
              <div className="mb-6">
                <h3 className="text-xl font-bold">
                  {esProducto ? 'Agregar producto' : 'Agregar recurso a la Biblioteca'}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {esProducto
                    ? 'Sube una fotografía con las características del equipo.'
                    : 'Sube videos, imágenes de tips de ventas o documentos PDF.'}
                </p>
              </div>

              <form onSubmit={subirContenido} className="space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">Marca</label>
                    <select
                      value={marca}
                      onChange={e => setMarca(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
                    >
                      {esBiblioteca && <option value="GENERAL">General (todas las marcas)</option>}
                      <option value="TECNO">TECNO</option>
                      <option value="XIAOMI">XIAOMI</option>
                      <option value="SHARP">SHARP</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">Categoría</label>
                    <input
                      type="text"
                      value={categoria}
                      onChange={e => setCategoria(e.target.value)}
                      placeholder={esProducto ? 'Ej. Smartphones' : 'Ej. Técnicas de venta'}
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Título</label>
                  <input
                    type="text"
                    required
                    value={titulo}
                    onChange={e => setTitulo(e.target.value)}
                    placeholder={esProducto ? 'Ej. TECNO Spark 50' : 'Ej. Cómo abordar a un cliente'}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Descripción</label>
                  <textarea
                    value={descripcion}
                    onChange={e => setDescripcion(e.target.value)}
                    rows={3}
                    placeholder="Agrega una descripción del contenido..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#1769AA]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    {esProducto ? 'Fotografía del producto' : 'Archivo (imagen, video o PDF)'}
                  </label>

                  <label
                    htmlFor="archivo-contenido"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center transition hover:border-[#1769AA] hover:bg-blue-50"
                  >
                    {esProducto ? (
                      <Image size={34} className="text-[#1769AA]" />
                    ) : (
                      <Upload size={34} className="text-[#1769AA]" />
                    )}

                    <span className="mt-3 text-sm font-semibold">Seleccionar archivo</span>
                    <span className="mt-1 text-xs text-slate-500">
                      {esProducto ? 'Formatos de imagen' : 'Imágenes, MP4, WebM, MOV o PDF'}
                    </span>

                    <input
                      id="archivo-contenido"
                      type="file"
                      accept={esProducto ? 'image/*' : 'image/*,video/mp4,video/webm,video/quicktime,application/pdf'}
                      className="hidden"
                      onChange={e => setArchivo(e.target.files?.[0] || null)}
                    />
                  </label>

                  {archivo && (
                    <p className="mt-3 break-all text-sm font-medium text-[#1769AA]">
                      Archivo seleccionado: {archivo.name}
                      {' · '}
                      {(archivo.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  )}
                </div>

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

                <button
                  type="submit"
                  disabled={subiendo}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558a] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {subiendo ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Subiendo archivo...
                    </>
                  ) : (
                    <>
                      <Upload size={18} />
                      Subir contenido
                    </>
                  )}
                </button>
              </form>
            </div>

            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">Contenido cargado</h3>
                  <p className="mt-1 text-sm text-slate-500">Edita, elimina y organiza tus archivos.</p>
                </div>

                <select
                  value={filtroMarca}
                  onChange={e => setFiltroMarca(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold"
                >
                  <option value="TODAS">Todas las marcas</option>
                  <option value="GENERAL">General</option>
                  <option value="TECNO">TECNO</option>
                  <option value="XIAOMI">XIAOMI</option>
                  <option value="SHARP">SHARP</option>
                </select>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
              )}

              {cargando ? (
                <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">Cargando contenido...</div>
              ) : contenidosFiltrados.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <FileText size={34} className="mx-auto text-slate-400" />
                  <h4 className="mt-3 font-bold">Todavía no hay contenido</h4>
                  <p className="mt-1 text-sm text-slate-500">Los archivos que subas aparecerán aquí.</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {contenidosFiltrados.map(item => {
                    const listaMarca = contenidosFiltrados
                      .filter(contenido => contenido.marca === item.marca)
                      .sort((a, b) => (a.orden || 0) - (b.orden || 0))

                    const posicion = listaMarca.findIndex(contenido => contenido.id === item.id)
                    const estaEditando = editando === item.id
                    const esVideo = item.archivo_tipo?.startsWith('video/')
                    const esImagen = item.archivo_tipo?.startsWith('image/')

                    return (
                      <div key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        {item.url && esImagen ? (
                          <img src={item.url} alt={item.titulo} className="h-48 w-full bg-slate-100 object-contain p-3" />
                        ) : item.url && esVideo ? (
                          <video src={item.url} controls className="h-48 w-full bg-black object-contain" />
                        ) : (
                          <div className="flex h-36 items-center justify-center bg-slate-100">
                            <FileText size={45} className="text-[#1769AA]" />
                          </div>
                        )}

                        <div className="space-y-3 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1769AA]">{item.marca}</span>
                            <span className="text-xs text-slate-400">{item.categoria || 'General'}</span>
                          </div>

                          {estaEditando ? (
                            <div className="space-y-3">
                              <input
                                value={tituloEdicion}
                                onChange={e => setTituloEdicion(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                              />
                              <textarea
                                value={descripcionEdicion}
                                onChange={e => setDescripcionEdicion(e.target.value)}
                                rows={3}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => guardarEdicion(item.id)}
                                  disabled={guardandoEdicion}
                                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1769AA] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                  {guardandoEdicion ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                                  Guardar
                                </button>
                                <button onClick={() => setEditando(null)} className="rounded-lg border border-slate-300 px-3 py-2">
                                  <X size={17} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <h4 className="font-bold">{item.titulo}</h4>
                              {item.descripcion && <p className="text-sm text-slate-500">{item.descripcion}</p>}

                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-2 pt-1 text-sm font-semibold text-[#1769AA] hover:underline"
                                >
                                  <Download size={16} />
                                  Abrir archivo
                                </a>
                              )}

                              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                                <button onClick={() => iniciarEdicion(item)} className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                  <Pencil size={14} /> Editar
                                </button>

                                <button
                                  onClick={() => eliminarContenido(item)}
                                  disabled={eliminando === item.id}
                                  className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                  {eliminando === item.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                  Eliminar
                                </button>

                                <div className="ml-auto flex gap-1">
                                  <button onClick={() => moverContenido(item, -1)} disabled={ordenando || posicion === 0} className="rounded-lg border border-slate-300 p-2 text-slate-600 disabled:opacity-30">
                                    <ArrowUp size={15} />
                                  </button>
                                  <button onClick={() => moverContenido(item, 1)} disabled={ordenando || posicion === listaMarca.length - 1} className="rounded-lg border border-slate-300 p-2 text-slate-600 disabled:opacity-30">
                                    <ArrowDown size={15} />
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        ) : seccionActiva === 'Evaluaciones' ? (
          <AdminEvaluaciones />
        ) : seccionActiva === 'Capacitaciones' ? (
          <Capacitaciones
            perfil={perfil}
            modoAdministracion={true}
          />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold">Administrar {seccionActiva.toLowerCase()}</h3>
            <p className="mt-2 text-sm text-slate-600">Esta sección está preparada para incorporar sus herramientas.</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#1769AA]">PANEL DE CONTROL</p>
        <h2 className="mt-2 text-3xl font-black">Administración</h2>
        <p className="mt-2 text-sm text-slate-600">Gestiona los recursos y usuarios de Campus Virtual.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {secciones.map(({ icon: Icon, titulo, descripcion }) => (
          <button
            key={titulo}
            onClick={() => setSeccionActiva(titulo)}
            className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1769AA]/10 text-[#1769AA]">
              <Icon size={25} />
            </div>
            <h3 className="mt-5 text-lg font-bold">{titulo}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{descripcion}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
