
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  ImagePlus,
  Link as LinkIcon,
  Undo,
  Redo,
  Minus,
  Eye,
  Type,
  Loader2
} from 'lucide-react'

function EditorCapacitacion({ contenidoInicial, onChange }) {
  const [vistaPrevia, setVistaPrevia] = useState(false)
  const [subiendoImagen, setSubiendoImagen] = useState(false)
  const [errorImagen, setErrorImagen] = useState('')
  const inputImagen = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          class: 'rounded-xl max-w-full h-auto my-5'
        }
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer'
        }
      })
    ],
    content: contenidoInicial || '',
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-slate max-w-none min-h-[400px] p-6 outline-none focus:outline-none'
      }
    }
  })

  useEffect(() => {
    if (editor && contenidoInicial !== undefined) {
      const contenidoActual = editor.getHTML()

      if (contenidoInicial !== contenidoActual) {
        editor.commands.setContent(contenidoInicial || '', {
          emitUpdate: false
        })
      }
    }
  }, [contenidoInicial, editor])

  if (!editor) return null

  async function subirImagen(event) {
    const archivo = event.target.files?.[0]
    if (!archivo) return

    setErrorImagen('')

    if (!archivo.type.startsWith('image/')) {
      setErrorImagen('Selecciona un archivo de imagen válido.')
      event.target.value = ''
      return
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setErrorImagen('La imagen no puede superar los 5 MB.')
      event.target.value = ''
      return
    }

    setSubiendoImagen(true)

    try {
      const extension = archivo.name.split('.').pop()?.toLowerCase() || 'jpg'
      const nombreArchivo = `${Date.now()}-${crypto.randomUUID()}.${extension}`
      const ruta = `capacitaciones/${nombreArchivo}`

      const { error } = await supabase.storage
        .from('Campus contenido')
        .upload(ruta, archivo, {
          contentType: archivo.type,
          upsert: false
        })

      if (error) throw error

      const { data } = supabase.storage
        .from('Campus contenido')
        .getPublicUrl(ruta)

      if (!data?.publicUrl) {
        throw new Error('No se pudo obtener la dirección de la imagen.')
      }

      editor.chain().focus().setImage({
        src: data.publicUrl,
        alt: archivo.name
      }).run()

    } catch (error) {
      setErrorImagen(error.message || 'No se pudo subir la imagen.')
    } finally {
      setSubiendoImagen(false)
      event.target.value = ''
    }
  }

  function insertarEnlace() {
    const url = window.prompt('Ingresa el enlace:')

    if (url) {
      editor.chain().focus()
        .extendMarkRange('link')
        .setLink({ href: url })
        .run()
    }
  }

  const botones = [
    {
      icon: Bold,
      title: 'Negrita',
      action: () => editor.chain().focus().toggleBold().run(),
      active: editor.isActive('bold')
    },
    {
      icon: Italic,
      title: 'Cursiva',
      action: () => editor.chain().focus().toggleItalic().run(),
      active: editor.isActive('italic')
    },
    {
      icon: Heading1,
      title: 'Título principal',
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      active: editor.isActive('heading', { level: 1 })
    },
    {
      icon: Heading2,
      title: 'Subtítulo',
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      active: editor.isActive('heading', { level: 2 })
    },
    {
      icon: List,
      title: 'Viñetas',
      action: () => editor.chain().focus().toggleBulletList().run(),
      active: editor.isActive('bulletList')
    },
    {
      icon: ListOrdered,
      title: 'Lista numerada',
      action: () => editor.chain().focus().toggleOrderedList().run(),
      active: editor.isActive('orderedList')
    }
  ]

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2">
          <Type size={18} className="text-[#1769AA]" />
          <span className="text-sm font-bold text-[#10243B]">
            Editor de contenido
          </span>
        </div>

        <button
          type="button"
          onClick={() => setVistaPrevia(!vistaPrevia)}
          className="flex items-center gap-2 rounded-lg bg-[#10243B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1769AA]"
        >
          <Eye size={15} />
          {vistaPrevia ? 'Volver al editor' : 'Vista previa'}
        </button>
      </div>

      {!vistaPrevia && (
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white p-2">

          {botones.map(({ icon: Icon, title, action, active }) => (
            <button
              key={title}
              type="button"
              title={title}
              onClick={action}
              className={`rounded-lg p-2 transition ${
                active
                  ? 'bg-blue-100 text-[#1769AA]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={18} />
            </button>
          ))}

          <div className="mx-1 h-6 w-px bg-slate-200" />

          <button
            type="button"
            title="Subir imagen desde el computador"
            onClick={() => inputImagen.current?.click()}
            disabled={subiendoImagen}
            className="flex items-center gap-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            {subiendoImagen
              ? <Loader2 size={18} className="animate-spin" />
              : <ImagePlus size={18} />}
          </button>

          <input
            ref={inputImagen}
            type="file"
            accept="image/*"
            onChange={subirImagen}
            className="hidden"
          />

          <button
            type="button"
            title="Insertar enlace"
            onClick={insertarEnlace}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <LinkIcon size={18} />
          </button>

          <button
            type="button"
            title="Línea divisoria"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Minus size={18} />
          </button>

          <div className="mx-1 h-6 w-px bg-slate-200" />

          <button
            type="button"
            title="Deshacer"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
          >
            <Undo size={18} />
          </button>

          <button
            type="button"
            title="Rehacer"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
          >
            <Redo size={18} />
          </button>
        </div>
      )}

      {errorImagen && (
        <p className="bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorImagen}
        </p>
      )}

      <div className="min-h-[400px] bg-white">
        {vistaPrevia ? (
          <div
            className="prose prose-slate max-w-none p-6"
            dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
          />
        ) : (
          <EditorContent editor={editor} />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
        <span className="text-xs text-slate-500">
          Contenido de capacitación
        </span>
        <span className="text-xs text-slate-400">
          Editor visual Campus Virtual
        </span>
      </div>
    </div>
  )
}

export default EditorCapacitacion
