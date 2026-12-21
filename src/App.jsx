
import {
  LayoutDashboard,
  GraduationCap,
  Smartphone,
  ClipboardCheck,
  Library,
  Settings,
  Search,
  Bell,
  ArrowUpRight,
  BookOpen,
  PlayCircle,
  Zap,
  Menu,
  X,
  LogOut,
  Image,
  Download,
  FileText
} from 'lucide-react'

import { useEffect, useState } from 'react'
import Auth from './Auth'
import Admin from './Admin'
import Evaluaciones from './Evaluaciones'
import { supabase } from './supabase'

const modules = [
  { name: 'Capacitaciones', description: 'Aprende y desarrolla tus habilidades.', icon: GraduationCap, count: '12 módulos' },
  { name: 'Productos', description: 'Conoce equipos y sus características.', icon: Smartphone, count: 'Catálogo' },
  { name: 'Evaluaciones', description: 'Comprueba tus conocimientos.', icon: ClipboardCheck, count: '4 pruebas' },
  { name: 'Biblioteca', description: 'Fichas técnicas, videos y recursos comerciales.', icon: Library, count: 'Materiales' }
]

const brands = [
  { name: 'TECNO', detail: 'Teléfonos inteligentes y tecnología', color: '#168bff' },
  { name: 'XIAOMI', detail: 'Televisores, monitores y accesorios', color: '#ff8133' },
  { name: 'SHARP', detail: 'Televisores y entretenimiento', color: '#e53935' }
]

const navigation = [
  [LayoutDashboard, 'Inicio'],
  [GraduationCap, 'Capacitaciones'],
  [Smartphone, 'Productos'],
  [ClipboardCheck, 'Evaluaciones'],
  [Library, 'Biblioteca']
]

const BUCKET = 'Campus contenido'

function App() {
  const [active, setActive] = useState('Inicio')
  const [menuOpen, setMenuOpen] = useState(false)
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [perfil, setPerfil] = useState(null)

  const [productosMarca, setProductosMarca] = useState([])
  const [cargandoProductos, setCargandoProductos] = useState(false)
  const [errorProductos, setErrorProductos] = useState('')
  const [productoAbierto, setProductoAbierto] = useState(null)

  // Guarda desde dónde se ingresó al catálogo
  const [origenCatalogo, setOrigenCatalogo] = useState('Inicio')

  const [recursosBiblioteca, setRecursosBiblioteca] = useState([])
  const [cargandoBiblioteca, setCargandoBiblioteca] = useState(false)
  const [errorBiblioteca, setErrorBiblioteca] = useState('')
  const [filtroBiblioteca, setFiltroBiblioteca] = useState('TODAS')
  const [categoriaBiblioteca, setCategoriaBiblioteca] = useState('TODAS')
  const [recursoAbierto, setRecursoAbierto] = useState(null)

  async function cerrarSesion() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Error al cerrar sesión:', error.message)
      alert('No se pudo cerrar la sesión. Intenta nuevamente.')
    }
  }

  async function descargarArchivo(item) {
    try {
      const respuesta = await fetch(item.url)

      if (!respuesta.ok) throw new Error('No se pudo descargar el archivo')

      const archivo = await respuesta.blob()
      const urlTemporal = URL.createObjectURL(archivo)
      const enlace = document.createElement('a')

      enlace.href = urlTemporal
      enlace.download = item.archivo_nombre || item.titulo

      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()

      setTimeout(() => URL.revokeObjectURL(urlTemporal), 1000)
    } catch (error) {
      console.error('Error al descargar:', error)
      alert('No se pudo descargar el archivo. Intenta nuevamente.')
    }
  }

  const navigationUsuario = [
    ...navigation,
    ...(perfil?.rol === 'administrador' ? [[Settings, 'Administración']] : [])
  ]

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCheckingSession(false)
    })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nuevaSession) => {
      setSession(nuevaSession)
      setCheckingSession(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    async function cargarPerfil() {
      if (!session) {
        setPerfil(null)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('nombre, email, rol, estado')
        .eq('id', session.user.id)
        .single()

      if (error) {
        console.error('Error al cargar perfil:', error)
        setPerfil(null)
        return
      }

      setPerfil(data)
    }

    cargarPerfil()
  }, [session])

  // Cargar catálogo de productos
  useEffect(() => {
    let cancelado = false

    async function cargarProductos() {
      if (!['TECNO', 'XIAOMI', 'SHARP'].includes(active)) {
        setProductosMarca([])
        setErrorProductos('')
        setCargandoProductos(false)
        return
      }

      setCargandoProductos(true)
      setErrorProductos('')
      setProductosMarca([])

      const { data, error } = await supabase
        .from('campus_contenido')
        .select('*')
        .eq('marca', active)
        .eq('tipo', 'producto')
        .order('orden', { ascending: true })
        .order('creado_en', { ascending: false })

      if (cancelado) return

      if (error) {
        setErrorProductos(error.message)
        setCargandoProductos(false)
        return
      }

      const productosConUrl = await Promise.all(
        (data || []).map(async producto => {
          const { data: urlData, error: urlError } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(producto.archivo_path, 3600)

          return {
            ...producto,
            url: urlError ? null : urlData?.signedUrl || null
          }
        })
      )

      if (cancelado) return

      setProductosMarca(productosConUrl)
      setCargandoProductos(false)
    }

    cargarProductos()

    return () => {
      cancelado = true
    }
  }, [active])

  // Cargar Biblioteca
  useEffect(() => {
    let cancelado = false

    async function cargarBiblioteca() {
      if (active !== 'Biblioteca') {
        setRecursosBiblioteca([])
        setErrorBiblioteca('')
        setCargandoBiblioteca(false)
        return
      }

      setCargandoBiblioteca(true)
      setErrorBiblioteca('')

      const { data, error } = await supabase
        .from('campus_contenido')
        .select('*')
        .eq('tipo', 'documento')
        .order('orden', { ascending: true })
        .order('creado_en', { ascending: false })

      if (cancelado) return

      if (error) {
        console.error('Error al cargar Biblioteca:', error)
        setErrorBiblioteca(error.message)
        setCargandoBiblioteca(false)
        return
      }

      const recursosConUrl = await Promise.all(
        (data || []).map(async recurso => {
          const { data: urlData, error: urlError } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(recurso.archivo_path, 3600)

          return {
            ...recurso,
            url: urlError ? null : urlData?.signedUrl || null
          }
        })
      )

      if (cancelado) return

      setRecursosBiblioteca(recursosConUrl)
      setCargandoBiblioteca(false)
    }

    cargarBiblioteca()

    return () => {
      cancelado = true
    }
  }, [active])

  if (checkingSession || (session && !perfil)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#AEB7C2] text-[#10243B]">
        Cargando Campus Virtual...
      </div>
    )
  }

  if (!session) return <Auth />

  if (perfil.estado === 'suspendido') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#AEB7C2] p-6 text-center text-[#10243B]">
        <div>
          <h2 className="text-2xl font-bold">Cuenta suspendida</h2>
          <p className="mt-3 text-sm">Tu cuenta se encuentra suspendida. Contacta al administrador.</p>
          <button
            onClick={cerrarSesion}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#10243B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1769AA]"
          >
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  const marcasBiblioteca = ['TODAS', 'GENERAL', 'TECNO', 'XIAOMI', 'SHARP']

  const recursosFiltrados = recursosBiblioteca.filter(recurso => {
    const coincideMarca =
      filtroBiblioteca === 'TODAS' || recurso.marca === filtroBiblioteca

    const coincideCategoria =
      categoriaBiblioteca === 'TODAS' || recurso.categoria === categoriaBiblioteca

    return coincideMarca && coincideCategoria
  })

  const categoriasDisponibles = [
    ...new Set(
      recursosBiblioteca
        .filter(recurso =>
          filtroBiblioteca === 'TODAS' || recurso.marca === filtroBiblioteca
        )
        .map(recurso => recurso.categoria)
        .filter(Boolean)
    )
  ]

  function tipoRecurso(recurso) {
    if (recurso.archivo_tipo?.startsWith('video/')) return 'video'
    if (recurso.archivo_tipo?.startsWith('image/')) return 'imagen'
    if (recurso.archivo_tipo === 'application/pdf') return 'pdf'
    return 'archivo'
  }

  return (
    <div className="min-h-screen bg-[#AEB7C2] text-[#10243B] md:flex">

      {/* MENÚ LATERAL */}
      <aside className="hidden w-64 shrink-0 bg-[#10243B] p-6 text-white md:flex md:flex-col">
        <div className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1769AA]">
            <Zap size={23} />
          </div>
          <div>
            <h1 className="font-black tracking-wide">CAMPUS</h1>
            <p className="text-[10px] tracking-[4px] text-blue-300">VIRTUAL</p>
          </div>
        </div>

        <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          MENÚ PRINCIPAL
        </p>

        <nav className="space-y-2">
          {navigationUsuario.map(([Icon, label]) => (
            <button
              key={label}
              onClick={() => setActive(label)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                active === label
                  ? 'bg-[#1769AA] text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/15 pt-5">
          <button
            onClick={cerrarSesion}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>

          <p className="mt-6 text-[10px] text-slate-400">CAMPUS VIRTUAL © 2026</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 md:pb-0">

        {/* ENCABEZADO */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#10243B]/10 bg-[#D5E0EC] px-4 md:h-20 md:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 hover:bg-slate-200 md:hidden"
              aria-label="Abrir menú"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>

            <span className="text-xs text-slate-500 md:text-sm">
              Campus Virtual / <b className="text-[#10243B]">{active}</b>
            </span>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <Search className="text-slate-500" size={19} />
            <Bell className="text-slate-500" size={19} />

            {/* AVATAR CON INICIALES DEL USUARIO */}
            <div
              title={perfil?.nombre || session.user.email || 'Usuario'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1769AA] text-sm font-bold text-white"
            >
              {(() => {
                const nombre = (perfil?.nombre || session.user.email || '').trim()
                const palabras = nombre.split(/\s+/).filter(Boolean)

                if (palabras.length >= 2) {
                  return `${palabras[0][0]}${palabras[palabras.length - 1][0]}`.toUpperCase()
                }

                return palabras.length === 1
                  ? palabras[0].substring(0, 2).toUpperCase()
                  : 'CV'
              })()}
            </div>
          </div>
        </header>

        {/* MENÚ MÓVIL */}
        {menuOpen && (
          <div className="absolute left-0 right-0 z-30 bg-[#10243B] p-4 text-white shadow-xl md:hidden">
            <nav className="space-y-1">
              {navigationUsuario.map(([Icon, label]) => (
                <button
                  key={label}
                  onClick={() => {
                    setActive(label)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm hover:bg-white/10"
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </nav>

            <div className="mt-3 border-t border-white/15 pt-3">
              <button
                onClick={() => {
                  setMenuOpen(false)
                  cerrarSesion()
                }}
                className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <LogOut size={19} />
                Cerrar sesión
              </button>
            </div>
          </div>
        )}

        {/* ADMINISTRACIÓN */}
        {active === 'Administración' ? (
          <Admin />

        ) : active === 'Evaluaciones' ? (

          <Evaluaciones />

        ) : active === 'Productos' ? (

          /* SELECCIÓN DE MARCAS EN PRODUCTOS */
          <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
            <section>
              <h2 className="text-3xl font-black">Catálogo de productos</h2>
              <p className="mt-2 text-sm text-slate-600">
                Selecciona una marca para explorar sus productos y características.
              </p>
            </section>

            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
              {brands.map(brand => (
                <button
                  key={brand.name}
                  onClick={() => {
                    setOrigenCatalogo('Productos')
                    setProductoAbierto(null)
                    setActive(brand.name)
                  }}
                  className="group rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div
                    className="mb-6 h-1.5 w-14 rounded-full"
                    style={{ background: brand.color }}
                  />

                  <h3 className="text-2xl font-black tracking-wide">
                    {brand.name}
                  </h3>

                  <p className="mt-2 text-sm text-slate-600">
                    {brand.detail}
                  </p>

                  <div className="mt-7 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1769AA]">
                      Explorar catálogo
                    </span>
                    <ArrowUpRight
                      size={19}
                      className="text-[#1769AA] transition group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

        ) : active === 'Inicio' ? (

          <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:space-y-10 md:p-10">
            <section className="relative overflow-hidden rounded-2xl bg-[#10243B] p-6 text-white shadow-sm md:rounded-3xl md:p-12">
              <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#1769AA]/40 blur-3xl" />
              <div className="relative max-w-2xl">
                <span className="rounded-full border border-blue-300/30 bg-[#1769AA]/30 px-3 py-1 text-[10px] font-bold tracking-widest text-blue-100">
                  CONOCIMIENTO • CAPACITACIÓN • VENTAS
                </span>
                <h2 className="mt-5 text-3xl font-black leading-tight md:mt-6 md:text-5xl">
                  Bienvenido a <span className="text-blue-300">Campus Virtual.</span>
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-7 text-slate-200">
                  Tu espacio de conocimiento comercial. Aprende sobre productos,
                  desarrolla tus habilidades y lleva tus ventas al siguiente nivel.
                </p>
                <button
                  onClick={() => setActive('Capacitaciones')}
                  className="mt-6 flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-bold text-white hover:bg-blue-600"
                >
                  Explorar capacitaciones <ArrowUpRight size={17} />
                </button>
              </div>
            </section>

            <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">Centro de aprendizaje</h3>
                  <p className="mt-1 text-sm text-slate-600">Todo lo que necesitas para mejorar tu desempeño.</p>
                </div>
                <BookOpen className="text-[#1769AA]" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {modules.map(({ name, description, icon: Icon, count }) => (
                  <button
                    key={name}
                    onClick={() => setActive(name)}
                    className="group rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1769AA]/10 text-[#1769AA]">
                      <Icon size={23} />
                    </div>
                    <h4 className="font-bold">{name}</h4>
                    <p className="mt-2 min-h-10 text-xs leading-5 text-slate-600">{description}</p>
                    <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
                      {count}
                      <ArrowUpRight size={16} className="text-[#1769AA]" />
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-xl font-bold">Marcas disponibles</h3>
              <p className="mb-5 mt-1 text-sm text-slate-600">Explora nuestro ecosistema de productos.</p>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {brands.map(brand => (
                  <div key={brand.name} className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-6 shadow-sm">
                    <div className="mb-5 h-1 w-12 rounded-full" style={{ background: brand.color }} />
                    <h4 className="text-2xl font-black tracking-wide">{brand.name}</h4>
                    <p className="mt-2 text-xs text-slate-600">{brand.detail}</p>
                    <button
                      onClick={() => {
                        setOrigenCatalogo('Inicio')
                        setProductoAbierto(null)
                        setActive(brand.name)
                      }}
                      className="mt-6 flex items-center gap-2 text-xs font-semibold text-[#1769AA]"
                    >
                      Explorar marca <ArrowUpRight size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-5 shadow-sm md:p-6">
              <div className="flex items-center gap-3">
                <PlayCircle className="text-[#1769AA]" size={25} />
                <div>
                  <h3 className="font-bold">Próximamente</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Nuevas capacitaciones, recursos y herramientas comerciales.
                  </p>
                </div>
              </div>
            </section>

            <footer className="border-t border-[#10243B]/15 py-6 text-center text-xs text-slate-600">
              CAMPUS VIRTUAL · APRENDE. CONOCE. VENDE.
            </footer>
          </div>

        ) : ['TECNO', 'XIAOMI', 'SHARP'].includes(active) ? (

          /* CATÁLOGO DE PRODUCTOS */
          <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
            <section>
              <button
                onClick={() => {
                  setActive(origenCatalogo)
                  setProductoAbierto(null)
                }}
                className="mb-5 text-sm font-semibold text-[#1769AA] hover:underline"
              >
                ← Volver a {origenCatalogo === 'Productos' ? 'Productos' : 'Inicio'}
              </button>
              <h2 className="text-3xl font-black">{active}</h2>
              <p className="mt-2 text-sm text-slate-600">Explora los productos y conoce sus características.</p>
            </section>

            {cargandoProductos ? (
              <div className="rounded-2xl bg-[#D5E0EC] p-10 text-center">Cargando productos...</div>
            ) : errorProductos ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                No se pudieron cargar los productos: {errorProductos}
              </div>
            ) : productosMarca.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-[#D5E0EC] p-10 text-center">
                <Smartphone size={40} className="mx-auto text-slate-400" />
                <h3 className="mt-4 text-lg font-bold">Próximamente nuevos productos</h3>
                <p className="mt-2 text-sm text-slate-600">Todavía no hay productos cargados para {active}.</p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {productosMarca.map(producto => (
                  <article key={producto.id} className="overflow-hidden rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                    {producto.url ? (
                      <button onClick={() => setProductoAbierto(producto)} className="block w-full cursor-zoom-in bg-white" title="Abrir imagen en tamaño completo">
                        <img src={producto.url} alt={producto.titulo} className="h-56 w-full object-contain p-4" />
                        <p className="pb-3 text-xs text-[#1769AA]">Clic para ampliar imagen</p>
                      </button>
                    ) : (
                      <div className="flex h-56 items-center justify-center bg-white">
                        <Image size={45} className="text-slate-300" />
                      </div>
                    )}
                    <div className="space-y-3 p-5">
                      <span className="rounded-full bg-[#1769AA]/10 px-3 py-1 text-xs font-bold text-[#1769AA]">{producto.categoria || 'Producto'}</span>
                      <h3 className="text-lg font-black">{producto.titulo}</h3>
                      {producto.descripcion && <p className="text-sm leading-6 text-slate-600">{producto.descripcion}</p>}
                      {producto.url && (
                        <button
                          onClick={() => descargarArchivo(producto)}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]"
                        >
                          <Download size={17} /> Descargar imagen
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {productoAbierto && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10243B]/90 p-4" onClick={() => setProductoAbierto(null)}>
                <div className="relative max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-[#D5E0EC] p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                  <button onClick={() => setProductoAbierto(null)} className="absolute right-4 top-4 z-10 rounded-full bg-[#10243B] p-2 text-white hover:bg-[#1769AA]">
                    <X size={20} />
                  </button>
                  <h3 className="mb-4 pr-12 text-lg font-bold">{productoAbierto.titulo}</h3>
                  <img src={productoAbierto.url} alt={productoAbierto.titulo} className="mx-auto max-h-[65vh] w-full object-contain" />
                  <button onClick={() => descargarArchivo(productoAbierto)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]">
                    <Download size={18} /> Descargar imagen
                  </button>
                </div>
              </div>
            )}
          </div>

        ) : active === 'Biblioteca' ? (

          /* BIBLIOTECA */
          <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-6 md:p-10">
            <section>
              <h2 className="text-3xl font-black">Biblioteca comercial</h2>
              <p className="mt-2 text-sm text-slate-600">
                Videos, imágenes y documentos para potenciar tus ventas.
              </p>
            </section>

            <section className="rounded-2xl bg-[#10243B] p-6 text-white md:p-8">
              <div className="flex items-center gap-3">
                <BookOpen size={30} className="text-blue-300" />
                <div>
                  <h3 className="text-xl font-bold">Aprende. Aplica. Vende.</h3>
                  <p className="mt-1 text-sm text-slate-300">
                    Encuentra recursos prácticos para tu día a día en tienda.
                  </p>
                </div>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">Filtrar por marca</label>
                <select
                  value={filtroBiblioteca}
                  onChange={e => {
                    setFiltroBiblioteca(e.target.value)
                    setCategoriaBiblioteca('TODAS')
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-[#D5E0EC] px-4 py-3 text-sm"
                >
                  {marcasBiblioteca.map(marca => (
                    <option key={marca} value={marca}>
                      {marca === 'TODAS' ? 'Todas las marcas' : marca}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Filtrar por categoría</label>
                <select
                  value={categoriaBiblioteca}
                  onChange={e => setCategoriaBiblioteca(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#D5E0EC] px-4 py-3 text-sm"
                >
                  <option value="TODAS">Todas las categorías</option>
                  {categoriasDisponibles.map(categoria => (
                    <option key={categoria} value={categoria}>{categoria}</option>
                  ))}
                </select>
              </div>
            </section>

            {cargandoBiblioteca ? (
              <div className="rounded-2xl bg-[#D5E0EC] p-10 text-center">
                Cargando biblioteca...
              </div>
            ) : errorBiblioteca ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                No se pudo cargar la Biblioteca: {errorBiblioteca}
              </div>
            ) : recursosFiltrados.length === 0 ? (
              <div className="rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] p-10 text-center">
                <Library size={42} className="mx-auto text-slate-400" />
                <h3 className="mt-4 text-lg font-bold">Todavía no hay recursos disponibles</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Cuando se publiquen videos, imágenes o documentos aparecerán aquí.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {recursosFiltrados.map(recurso => {
                  const tipo = tipoRecurso(recurso)

                  return (
                    <article key={recurso.id} className="overflow-hidden rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] shadow-sm">
                      {tipo === 'video' && recurso.url ? (
                        <div className="bg-black">
                          <video
                            src={recurso.url}
                            controls
                            preload="metadata"
                            playsInline
                            className="aspect-video w-full"
                          >
                            Tu navegador no puede reproducir este video.
                          </video>
                        </div>
                      ) : tipo === 'imagen' && recurso.url ? (
                        <button
                          onClick={() => setRecursoAbierto(recurso)}
                          className="block w-full bg-white"
                        >
                          <img
                            src={recurso.url}
                            alt={recurso.titulo}
                            className="h-56 w-full object-contain p-3"
                          />
                          <p className="pb-3 text-xs text-[#1769AA]">Clic para ampliar imagen</p>
                        </button>
                      ) : (
                        <div className="flex h-44 flex-col items-center justify-center gap-2 bg-white text-[#1769AA]">
                          <FileText size={42} />
                          <span className="text-xs font-semibold">Documento PDF</span>
                        </div>
                      )}

                      <div className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#1769AA]/10 px-3 py-1 text-xs font-bold text-[#1769AA]">
                            {recurso.marca}
                          </span>
                          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                            {tipo === 'video' ? 'Video' : tipo === 'imagen' ? 'Imagen' : 'PDF'}
                          </span>
                        </div>

                        <h3 className="text-lg font-black">{recurso.titulo}</h3>

                        {recurso.categoria && (
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#1769AA]">
                            {recurso.categoria}
                          </p>
                        )}

                        {recurso.descripcion && (
                          <p className="text-sm leading-6 text-slate-600">{recurso.descripcion}</p>
                        )}

                        {tipo === 'pdf' && recurso.url && (
                          <a
                            href={recurso.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]"
                          >
                            <FileText size={17} /> Abrir documento PDF
                          </a>
                        )}

                        {tipo === 'imagen' && recurso.url && (
                          <button
                            onClick={() => descargarArchivo(recurso)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]"
                          >
                            <Download size={17} /> Descargar imagen
                          </button>
                        )}

                        {tipo === 'video' && recurso.url && (
                          <button
                            onClick={() => descargarArchivo(recurso)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]"
                          >
                            <Download size={17} /> Descargar video
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {recursoAbierto && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#10243B]/90 p-4"
                onClick={() => setRecursoAbierto(null)}
              >
                <div
                  className="relative max-h-[90vh] w-full max-w-5xl overflow-auto rounded-2xl bg-[#D5E0EC] p-4 shadow-2xl"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    onClick={() => setRecursoAbierto(null)}
                    className="absolute right-4 top-4 z-10 rounded-full bg-[#10243B] p-2 text-white hover:bg-[#1769AA]"
                  >
                    <X size={20} />
                  </button>
                  <h3 className="mb-4 pr-12 text-lg font-bold">{recursoAbierto.titulo}</h3>
                  <img
                    src={recursoAbierto.url}
                    alt={recursoAbierto.titulo}
                    className="mx-auto max-h-[70vh] w-full object-contain"
                  />
                  <button
                    onClick={() => descargarArchivo(recursoAbierto)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243B] px-4 py-3 text-sm font-bold text-white hover:bg-[#1769AA]"
                  >
                    <Download size={18} /> Descargar imagen
                  </button>
                </div>
              </div>
            )}
          </div>

        ) : (
          <div className="mx-auto max-w-7xl p-6 md:p-10">
            <h2 className="text-2xl font-bold">{active}</h2>
            <p className="mt-2 text-sm text-slate-600">
              Estamos preparando esta sección de Campus Virtual.
            </p>
          </div>
        )}

        {/* NAVEGACIÓN INFERIOR MÓVIL */}
        <nav className="fixed bottom-0 left-0 right-0 z-20 grid grid-cols-5 gap-1 border-t border-slate-200 bg-white px-2 py-2 shadow-lg md:hidden">
          {navigation.map(([Icon, label]) => (
            <button
              key={label}
              onClick={() => {
                setActive(label)
                setMenuOpen(false)
                setProductoAbierto(null)
                setRecursoAbierto(null)
              }}
              className={`flex min-w-0 flex-col items-center justify-center gap-2 rounded-lg px-1 py-2 text-center transition ${
                active === label
                  ? 'font-bold text-[#1769AA]'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Icon size={21} className="shrink-0" />
              <span className="w-full text-[9px] leading-tight tracking-tight">
                {label}
              </span>
            </button>
          ))}
        </nav>
      </main>
    </div>
  )
}

export default App
