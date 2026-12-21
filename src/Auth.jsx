
import { useState } from 'react'
import { supabase } from './supabase'
import { Zap } from 'lucide-react'

export default function Auth() {
  const [modo, setModo] = useState('login')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviarFormulario(e) {
    e.preventDefault()
    setMensaje('')
    setCargando(true)

    try {
      if (modo === 'registro') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { nombre }
          }
        })

        if (error) throw error

        setMensaje('Registro realizado. Revisa tu correo para confirmar la cuenta.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error
      }
    } catch (error) {
      setMensaje(error.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#AEB7C2] p-5">
      <div className="w-full max-w-md rounded-3xl bg-[#D5E0EC] p-8 shadow-xl">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1769AA] text-white">
            <Zap size={28} />
          </div>
          <h1 className="text-2xl font-black text-[#10243B]">
            CAMPUS VIRTUAL
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {modo === 'login' ? 'Ingresa a tu cuenta' : 'Crea tu cuenta de promotor'}
          </p>
        </div>

        <form onSubmit={enviarFormulario} className="space-y-4">
          {modo === 'registro' && (
            <input
              required
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              placeholder="Nombre completo"
              className="w-full rounded-xl border p-3 outline-none"
            />
          )}

          <input
            required
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Correo electrónico"
            className="w-full rounded-xl border p-3 outline-none"
          />

          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Contraseña (mínimo 6 caracteres)"
            className="w-full rounded-xl border p-3 outline-none"
          />

          <button
            disabled={cargando}
            className="w-full rounded-xl bg-[#1769AA] p-3 font-bold text-white disabled:opacity-50"
          >
            {cargando ? 'Procesando...' : modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        </form>

        {mensaje && (
          <p className="mt-4 rounded-xl bg-white p-3 text-center text-sm text-[#10243B]">
            {mensaje}
          </p>
        )}

        <button
          onClick={() => {
            setModo(modo === 'login' ? 'registro' : 'login')
            setMensaje('')
          }}
          className="mt-6 w-full text-sm font-semibold text-[#1769AA]"
        >
          {modo === 'login'
            ? '¿No tienes cuenta? Regístrate'
            : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
      </div>
    </div>
  )
}

