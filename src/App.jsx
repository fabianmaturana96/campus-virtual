
import {
  LayoutDashboard,
  GraduationCap,
  Smartphone,
  ClipboardCheck,
  Library,
  Users,
  Settings,
  Search,
  Bell,
  ArrowUpRight,
  BookOpen,
  PlayCircle,
  Zap
} from 'lucide-react'

const modules = [
  { name: 'Capacitaciones', description: 'Aprende y desarrolla tus habilidades.', icon: GraduationCap, count: '12 módulos' },
  { name: 'Productos', description: 'Conoce equipos y características.', icon: Smartphone, count: 'Catálogo' },
  { name: 'Evaluaciones', description: 'Comprueba tus conocimientos.', icon: ClipboardCheck, count: '4 pruebas' },
  { name: 'Biblioteca', description: 'Fichas técnicas, PDF y recursos.', icon: Library, count: 'Materiales' },
]

const brands = [
  { name: 'TECNO', detail: 'Smartphones y tecnología', color: '#168bff' },
  { name: 'XIAOMI', detail: 'TV, monitores y accesorios', color: '#ff8133' },
  { name: 'SHARP', detail: 'Televisores y entretenimiento', color: '#a78bfa' },
]

function App() {
  return (
    <div className="min-h-screen bg-[#080e18] text-slate-100 md:flex">

      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0b1422] p-6 md:flex md:flex-col">
        <div className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
            <Zap size={23} />
          </div>
          <div>
            <h1 className="font-black tracking-wider">AUSTRAL</h1>
            <p className="text-[10px] tracking-[4px] text-blue-400">RETAIL</p>
          </div>
        </div>

        <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          MENÚ PRINCIPAL
        </p>

        <nav className="space-y-2">
          {[
            [LayoutDashboard, 'Dashboard'],
            [GraduationCap, 'Capacitaciones'],
            [Smartphone, 'Productos'],
            [ClipboardCheck, 'Evaluaciones'],
            [Library, 'Biblioteca'],
            [Users, 'Comunidad'],
          ].map(([Icon, label], index) => (
            <div key={label} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${index === 0 ? 'bg-blue-500/15 text-blue-400' : 'text-slate-400 hover:bg-white/5'}`}>
              <Icon size={19} />
              {label}
            </div>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/10 pt-5">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <Settings size={18} /> Configuración
          </div>
          <p className="mt-6 text-[10px] text-slate-600">AUSTRAL RETAIL © 2026</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-20 items-center justify-between border-b border-white/10 px-5 md:px-10">
          <span className="text-sm text-slate-400">Plataforma / <b className="text-white">Inicio</b></span>
          <div className="flex items-center gap-5">
            <Search className="text-slate-400" size={19} />
            <Bell className="text-slate-400" size={19} />
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/20 text-sm font-bold text-blue-300">AR</div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-10 p-5 md:p-10">

          <section className="relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-[#102e54] via-[#10213a] to-[#111827] p-8 md:p-12">
            <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="relative max-w-2xl">
              <span className="rounded-full border border-blue-300/30 bg-blue-400/10 px-3 py-1 text-[10px] font-bold tracking-widest text-blue-300">
                KNOWLEDGE • TRAINING • SALES
              </span>
              <h2 className="mt-6 text-3xl font-black leading-tight md:text-5xl">
                Bienvenido a <span className="text-blue-400">Austral Retail.</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-slate-300">
                Tu espacio de conocimiento comercial. Aprende sobre productos,
                desarrolla tus habilidades y lleva tus ventas al siguiente nivel.
              </p>
              <button className="mt-7 flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold hover:bg-blue-400">
                Explorar capacitaciones <ArrowUpRight size={17} />
              </button>
            </div>
          </section>

          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Centro de aprendizaje</h3>
                <p className="mt-1 text-sm text-slate-500">Todo lo que necesitas para mejorar tu desempeño.</p>
              </div>
              <BookOpen className="text-blue-400" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {modules.map(({ name, description, icon: Icon, count }) => (
                <div key={name} className="group rounded-2xl border border-white/10 bg-[#101a29] p-5 transition hover:-translate-y-1 hover:border-blue-400/40">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                    <Icon size={23} />
                  </div>
                  <h4 className="font-bold">{name}</h4>
                  <p className="mt-2 min-h-10 text-xs leading-5 text-slate-400">{description}</p>
                  <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
                    {count}
                    <ArrowUpRight size={16} className="text-blue-400" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-xl font-bold">Marcas disponibles</h3>
            <p className="mb-5 mt-1 text-sm text-slate-500">Explora nuestro ecosistema de productos.</p>
            <div className="grid gap-4 md:grid-cols-3">
              {brands.map((brand) => (
                <div key={brand.name} className="rounded-2xl border border-white/10 bg-[#101a29] p-6">
                  <div className="mb-5 h-1 w-12 rounded-full" style={{ background: brand.color }} />
                  <h4 className="text-2xl font-black tracking-wide">{brand.name}</h4>
                  <p className="mt-2 text-xs text-slate-400">{brand.detail}</p>
                  <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-blue-400">
                    Explorar marca <ArrowUpRight size={15} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#101a29] p-6">
            <div className="flex items-center gap-3">
              <PlayCircle className="text-blue-400" size={25} />
              <div>
                <h3 className="font-bold">Próximamente</h3>
                <p className="mt-1 text-xs text-slate-400">Nuevas capacitaciones, recursos y herramientas comerciales.</p>
              </div>
            </div>
          </section>

          <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-600">
            AUSTRAL RETAIL · LEARN. KNOW. SELL.
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
