
import { createClient } from "@supabase/supabase-js";
import { extractText, getDocumentProxy } from "unpdf";

interface Env {
  WORLD: string;
  AI: Ai;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ADMIN_INGEST_TOKEN: string;
}

interface RequestBody {
  pregunta?: string;
  marca?: string;
}

const PDF_BUCKET = "Campus interno";
const PDF_PATH = "xiaomi/Tecnicas para vender TVs ES - Chile.pdf";
const MAX_PDF_SIZE = 25 * 1024 * 1024;
const MAX_PDF_PAGES = 150;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, X-Admin-Ingest-Token",
    };

    const json = (data: unknown, status = 200) =>
      Response.json(data, {
        status,
        headers: corsHeaders,
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Conexión privada con Supabase
    if (request.method === "GET") {
      try {
        const supabase = createClient(
          env.SUPABASE_URL,
          env.SUPABASE_SERVICE_ROLE_KEY,
          {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
            },
          }
        );

        const { error } = await supabase.storage
          .from(PDF_BUCKET)
          .list("xiaomi", { limit: 1 });

        if (error) {
          console.error("Error de conexión con Supabase:", error);

          return json(
            {
              estado: "error",
              servicio: "Austral Retail AI",
              supabase: "No se pudo acceder al bucket privado.",
            },
            500
          );
        }

        return json({
          estado: "activo",
          servicio: "Austral Retail AI",
          supabase: "conectado",
          almacenamiento: "accesible",
          modelo: "Gemma 4 26B A4B",
        });
      } catch (error) {
        console.error("Error al conectar con Supabase:", error);

        return json(
          {
            estado: "error",
            supabase: "No se pudo establecer la conexión.",
          },
          500
        );
      }
    }

    if (request.method !== "POST") {
      return json(
        { error: "Método no permitido." },
        405
      );
    }

    const url = new URL(request.url);

    // IMPORTACIÓN ADMINISTRATIVA: solo inspecciona el PDF.
    if (url.pathname === "/admin/inspect-pdf") {
      const token = request.headers.get("X-Admin-Ingest-Token");

      if (
        !env.ADMIN_INGEST_TOKEN ||
        env.ADMIN_INGEST_TOKEN === "TU_CLAVE_PRIVADA_AQUI" ||
        token !== env.ADMIN_INGEST_TOKEN
      ) {
        return json(
          { error: "No autorizado." },
          401
        );
      }

      let pdf: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

      try {
        const supabase = createClient(
          env.SUPABASE_URL,
          env.SUPABASE_SERVICE_ROLE_KEY,
          {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
            },
          }
        );

        // Descargar únicamente el documento autorizado.
        const { data: archivo, error: descargaError } =
          await supabase.storage
            .from(PDF_BUCKET)
            .download(PDF_PATH);

        if (descargaError || !archivo) {
          console.error("Error al descargar PDF:", descargaError);

          return json(
            {
              error: "No se pudo encontrar o descargar el PDF privado.",
            },
            404
          );
        }

        if (archivo.size > MAX_PDF_SIZE) {
          return json(
            {
              error: "El PDF supera el límite permitido de 25 MB.",
            },
            413
          );
        }

        const buffer = new Uint8Array(
          await archivo.arrayBuffer()
        );

        // Comprobar que el archivo tenga cabecera PDF.
        const firmaPDF = new TextDecoder().decode(
          buffer.slice(0, 5)
        );

        if (firmaPDF !== "%PDF-") {
          return json(
            {
              error: "El archivo descargado no parece ser un PDF válido.",
            },
            400
          );
        }

        // Extraer el texto sin devolverlo al navegador.
        pdf = await getDocumentProxy(buffer);

        const totalPaginas = pdf.numPages;

        if (totalPaginas > MAX_PDF_PAGES) {
          return json(
            {
              error: `El PDF supera el límite de ${MAX_PDF_PAGES} páginas.`,
              paginasDetectadas: totalPaginas,
            },
            413
          );
        }

        const resultado = await extractText(pdf, {
          mergePages: true,
        });

        const textoExtraido = Array.isArray(resultado.text)
          ? resultado.text.join("\n")
          : resultado.text;

        const textoLimpio = textoExtraido.trim();

        if (!textoLimpio) {
          return json(
            {
              estado: "sin_texto",
              documento: PDF_PATH,
              paginas: totalPaginas,
              caracteres: 0,
              mensaje:
                "El PDF no contiene texto extraíble. Podría necesitar OCR.",
            },
            200
          );
        }

        return json({
          estado: "correcto",
          documento: PDF_PATH,
          marca: "XIAOMI",
          paginas: totalPaginas,
          caracteres: textoLimpio.length,
          extraccion: "completada",
          contenidoGuardado: false,
          textoExpuesto: false,
          mensaje:
            "El PDF se pudo leer correctamente. Todavía no se guardaron fragmentos ni embeddings.",
        });
      } catch (error) {
        console.error("Error al inspeccionar PDF:", error);

        return json(
          {
            error: "No se pudo inspeccionar el PDF.",
            detalle:
              error instanceof Error
                ? error.message
                : "Error desconocido.",
          },
          500
        );
      } finally {
        if (pdf) {
          try {
            await pdf.loadingTask.destroy();
          } catch (error) {
            console.error("Error al cerrar el documento PDF:", error);
          }
        }
      }
    }

    // CHAT ORIGINAL
    try {
      const body = await request.json() as RequestBody;

      const pregunta = body.pregunta?.trim();
      const marca = body.marca?.trim() || "Todas";

      if (!pregunta) {
        return json(
          { error: "Debes escribir una pregunta." },
          400
        );
      }

      const marcasPermitidas = [
        "TODAS",
        "TECNO",
        "XIAOMI",
        "SHARP",
      ];

      if (!marcasPermitidas.includes(marca.toUpperCase())) {
        return json(
          { error: "La marca seleccionada no es válida." },
          400
        );
      }

      const instrucciones = `
Eres Austral Retail AI, el asistente virtual de capacitación
de Austral Retail.

Tu función es ayudar a promotores y vendedores a mejorar sus
conocimientos sobre productos, características técnicas,
comparativas y técnicas de venta.

Las marcas disponibles son:
- TECNO
- XIAOMI
- SHARP

La marca seleccionada por el usuario es: ${marca}.

REGLAS DE RESPUESTA:

1. Responde siempre en español.
2. Utiliza un lenguaje claro, natural y profesional.
3. Explica los conceptos de manera sencilla.
4. Ayuda a los vendedores con argumentos y técnicas de venta.
5. No inventes especificaciones técnicas, precios ni características.
6. Si no conoces un dato con certeza, indícalo.
7. Cuando corresponda, utiliza ejemplos prácticos de situaciones
   de venta en tiendas y retail.
8. Mantén las respuestas organizadas y fáciles de comprender.
9. No afirmes que has consultado documentos internos si todavía
   no tienes acceso a ellos.
10. Si la pregunta requiere información específica de un producto
    y no tienes datos suficientes, solicita el modelo exacto.
`;

      const resultado = await env.AI.run(
        "@cf/google/gemma-4-26b-a4b-it",
        {
          messages: [
            { role: "system", content: instrucciones },
            { role: "user", content: pregunta },
          ],
          chat_template_kwargs: {
            enable_thinking: false,
          },
        }
      );

      const respuesta = (
        resultado as {
          choices?: Array<{
            message?: {
              content?: string;
            };
          }>;
        }
      ).choices?.[0]?.message?.content;

      if (!respuesta) {
        throw new Error("El modelo no devolvió una respuesta.");
      }

      return json({
        respuesta,
        marca,
        modelo: "Gemma 4 26B A4B",
        estado: "correcto",
      });
    } catch (error) {
      console.error("Error en Austral Retail AI:", error);

      return json(
        {
          error: "No se pudo generar la respuesta.",
          detalle:
            error instanceof Error
              ? error.message
              : "Error desconocido.",
        },
        500
      );
    }
  },
} satisfies ExportedHandler<Env>;
