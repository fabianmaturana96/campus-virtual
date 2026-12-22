
import { useState } from 'react'
import {
  Bot,
  Send,
  Sparkles,
  User,
  ChevronDown,
  MessageCircle,
  Plus,
  Info
} from 'lucide-react'

const API_URL = "https://austral-ai.fabianmaturana96.workers.dev/";

const marcas = ['TODAS', 'TECNO', 'XIAOMI', 'SHARP']

const sugerencias = [
  '¿Cómo puedo mejorar mi speech de ventas?',
  '¿Qué características debo destacar de un producto?',
  '¿Cómo responder a las objeciones de un cliente?',
  '¿Qué diferencias hay entre los productos?'
]

export default function Asistente() {
  const [marca, setMarca] = useState('TODAS')
  const [pregunta, setPregunta] = useState('')
  const [mensajes, setMensajes] = useState([])
  const [cargando, setCargando] = useState(false)

  async function enviarPregunta(texto = pregunta) {
    const consulta = texto.trim()

    if (!consulta || cargando) return

    setMensajes(prev => [
      ...prev,
      { tipo: 'usuario', texto: consulta }
    ])

    setPregunta('')
    setCargando(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          pregunta: consulta,
          marca
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo obtener una respuesta.')
      }

      if (!data.respuesta) {
        throw new Error('La IA no devolvió una respuesta.')
      }

      setMensajes(prev => [
        ...prev,
        {
          tipo: 'asistente',
          texto: data.respuesta
        }
      ])

    } catch (error) {
      console.error('Error al consultar Austral AI:', error)

      setMensajes(prev => [
        ...prev,
        {
          tipo: 'asistente',
          texto: `No pude responder en este momento. ${error.message || 'Comprueba que el servidor de Austral AI esté funcionando.'}`
        }
      ])

    } finally {
      setCargando(false)
    }
  }

  function nuevaConversacion() {
    if (cargando) return

    setMensajes([])
    setPregunta('')
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-7xl flex-col p-4 sm:p-6 md:p-10">

      {/* ENCABEZADO */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1769AA]">
            <Sparkles size={17} />
            INTELIGENCIA ARTIFICIAL
          </div>

          <h2 className="text-3xl font-black">
            Asistente Campus Virtual
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Tu entrenador comercial, disponible para resolver tus dudas.
          </p>
        </div>

        <button
          onClick={nuevaConversacion}
          disabled={cargando}
          className="flex items-center gap-2 rounded-xl border border-[#10243B]/15 bg-[#D5E0EC] px-4 py-3 text-sm font-semibold hover:bg-white disabled:opacity-50"
        >
          <Plus size={17} />
          Nueva conversación
        </button>
      </div>

      {/* SELECTOR DE MARCA */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">
          Consultar sobre:
        </span>

        <div className="relative">
          <select
            value={marca}
            onChange={e => setMarca(e.target.value)}
            className="appearance-none rounded-xl border border-[#10243B]/15 bg-[#D5E0EC] py-3 pl-4 pr-10 text-sm font-bold outline-none focus:border-[#1769AA]"
          >
            {marcas.map(item => (
              <option key={item} value={item}>
                {item === 'TODAS' ? 'Todas las marcas' : item}
              </option>
            ))}
          </select>

          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          />
        </div>
      </div>

      {/* CHAT */}
      <div className="flex min-h-[500px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#10243B]/10 bg-[#D5E0EC] shadow-sm">

        {/* CABECERA DEL CHAT */}
        <div className="flex items-center gap-3 border-b border-[#10243B]/10 bg-[#10243B] px-5 py-4 text-white">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1769AA]">
            <Bot size={25} />
          </div>

          <div>
            <h3 className="font-bold">
              Asistente de Austral Retail
            </h3>

            <p className="text-xs text-slate-300">
              Capacitación · Productos · Ventas
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2 text-xs text-blue-200">
            <span className={`h-2 w-2 rounded-full ${cargando ? 'animate-pulse bg-yellow-400' : 'bg-blue-400'}`} />
            {cargando ? 'Pensando...' : 'IA conectada'}
          </div>
        </div>

        {/* MENSAJES */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">

          {mensajes.length === 0 ? (
            <div className="m-auto w-full max-w-2xl py-8 text-center">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1769AA]/10 text-[#1769AA]">
                <Sparkles size={32} />
              </div>

              <h3 className="text-2xl font-black">
                ¿En qué puedo ayudarte?
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
                Pregúntame sobre productos, características técnicas,
                técnicas de venta y capacitaciones.
              </p>

              <div className="mt-8 grid gap-3 text-left sm:grid-cols-2">
                {sugerencias.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => enviarPregunta(item)}
                    disabled={cargando}
                    className="flex items-start gap-3 rounded-xl border border-[#10243B]/10 bg-white p-4 text-sm transition hover:border-[#1769AA] hover:shadow-sm disabled:opacity-50"
                  >
                    <MessageCircle
                      size={18}
                      className="mt-0.5 shrink-0 text-[#1769AA]"
                    />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {mensajes.map((mensaje, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${
                    mensaje.tipo === 'usuario'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {mensaje.tipo === 'asistente' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1769AA] text-white">
                      <Bot size={19} />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${
                      mensaje.tipo === 'usuario'
                        ? 'bg-[#10243B] text-white'
                        : 'bg-white text-[#10243B]'
                    }`}
                  >
                    {mensaje.texto}
                  </div>

                  {mensaje.tipo === 'usuario' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1769AA] text-white">
                      <User size={19} />
                    </div>
                  )}
                </div>
              ))}

              {cargando && (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1769AA] text-white">
                    <Bot size={19} />
                  </div>

                  <div className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-500">
                    Austral Retail AI está pensando...
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* AVISO INFORMATIVO */}
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-5 text-blue-900">
          <Info size={17} className="mt-0.5 shrink-0" />
          <span>
            Asistente conectado a inteligencia artificial. Sus respuestas
            todavía no están basadas en la biblioteca interna de
            capacitaciones de Austral Retail.
          </span>
        </div>

        {/* CAMPO DE PREGUNTA */}
        <form
          onSubmit={e => {
            e.preventDefault()
            enviarPregunta()
          }}
          className="border-t border-[#10243B]/10 bg-white p-4"
        >
          <div className="flex items-end gap-3 rounded-xl border border-slate-200 bg-[#F5F8FC] p-2 focus-within:border-[#1769AA]">
            <textarea
              value={pregunta}
              onChange={e => setPregunta(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  enviarPregunta()
                }
              }}
              placeholder="Escribe tu pregunta aquí..."
              rows={2}
              disabled={cargando}
              className="max-h-32 min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!pregunta.trim() || cargando}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1769AA] text-white transition hover:bg-[#10243B] disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Enviar pregunta"
            >
              <Send size={19} />
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-400">
            CAMPUS VIRTUAL · ASISTENTE DE CAPACITACIÓN
          </p>
        </form>
      </div>
    </div>
  )
}
