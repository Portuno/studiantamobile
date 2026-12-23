/**
 * NaN Builders, del lado del servidor. La clave (NAN_API_KEY) vive acá y nunca viaja a la app.
 * Qué modelo hace qué (precios y pruebas de Deprocast, nov 2026):
 *  - oraculo: lo que ella ve en el momento → DeepSeek Flash (2–4 s, guarda en caché el prompt largo).
 *  - json: exámenes, tarjetas y resúmenes → DeepSeek Flash (100 % en seguir el formato; MiMo se salteaba reglas).
 *  - plan: pensar varias semanas → DeepSeek Pro, el razonador.
 *  - ojos: fotos de apuntes y comidas → DeepSeek Flash; Qwen de respaldo.
 *  - chico: frases cortas y etiquetas → MiMo Flash, el más barato.
 *  - oido: dictado → Whisper.
 */
export const CADENAS = {
  oraculo: ['deepseek-v4-flash', 'mimo-v2.6-flash', 'qwen3.8-flash'],
  json: ['deepseek-v4-flash', 'qwen3.8-flash', 'mimo-v2.6-flash'],
  plan: ['deepseek-v4-pro', 'deepseek-v4-flash'],
  ojos: ['deepseek-v4-flash', 'qwen3.8-flash'],
  chico: ['mimo-v2.6-flash', 'deepseek-v4-flash'],
} as const
export type Cadena = keyof typeof CADENAS
export type Parte = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export type Msj = { role: 'system' | 'user' | 'assistant'; content: string | Parte[] }

export class Falla extends Error { constructor(public codigo: number, m: string) { super(m) } }
const base = () => (process.env.NAN_BASE_URL || 'https://api.nan.builders/v1').replace(/\/+$/, '')
export function clave() {
  const k = process.env.NAN_API_KEY?.trim()
  if (!k) throw new Falla(503, 'El Oráculo todavía no está conectado (falta la clave de NaN en el servidor).')
  return k
}
const pedir = (modelo: string, mensajes: Msj[], mas: object, ms: number) =>
  fetch(`${base()}/chat/completions`, {
    method: 'POST', headers: { authorization: `Bearer ${clave()}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(ms),
    // DeepSeek y compañía piensan antes de escribir: con poco margen devuelven vacío. Solo se paga lo usado.
    body: JSON.stringify({ model: modelo, messages: mensajes, max_tokens: 16384, ...mas }),
  })

class Lleno extends Error { constructor(public espera: number) { super('HTTP 429') } }
/**
 * Recorre la cadena hasta que un modelo responde. 401 corta: es la clave, no el modelo.
 * NaN limita los pedidos simultáneos de la clave (429): se espera un poco y se vuelve a intentar.
 */
async function recorrer<T>(c: Cadena, f: (modelo: string) => Promise<T>): Promise<T> {
  for (let vuelta = 0; ; vuelta++) {
    let espera = 0
    for (const m of CADENAS[c]) {
      try { return await f(m) } catch (e: any) {
        if (e instanceof Falla && (e.codigo === 503 || e.codigo === 401)) throw e
        if (e instanceof Lleno) espera = Math.max(espera, e.espera)
        console.warn('[ia]', `${m}: ${e?.message ?? e}`.slice(0, 200))
      }
    }
    if (!espera) break
    if (vuelta === 4) throw new Falla(503, 'Hay muchas consultas a la vez. Probá en un minuto.')
    // Con algo de azar, para que los que esperan no vuelvan todos juntos.
    await new Promise((k) => setTimeout(k, espera + vuelta * 1500 + Math.random() * 1500))
  }
  throw new Falla(502, 'El Oráculo no pudo responder ahora. Probá de nuevo en un ratito.')
}
function revisar(r: Response) {
  if (r.status === 401) throw new Falla(401, 'La clave de NaN no vale.')
  if (r.status === 429) throw new Lleno(Math.min(8, Math.max(1.5, Number(r.headers.get('retry-after')) || 0)) * 1000)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
}
export function completar(c: Cadena, mensajes: Msj[], temperatura = 0.5): Promise<string> {
  return recorrer(c, async (m) => {
    const r = await pedir(m, mensajes, { temperature: temperatura }, c === 'plan' ? 110_000 : 75_000)
    revisar(r)
    const j: any = await r.json()
    const t = j.choices?.[0]?.message?.content?.trim()
    if (!t) throw new Error('vino vacío')
    return t
  })
}
/** El primer objeto JSON de un texto (a veces viene envuelto en ``` o con una frase antes). */
export function sacarJson(t: string): any {
  const a = t.indexOf('{'), b = t.lastIndexOf('}')
  if (a < 0 || b <= a) throw new Error('sin JSON')
  return JSON.parse(t.slice(a, b + 1))
}
/** Pide JSON y lo controla; si no cumple, prueba el modelo siguiente. */
export function enJson<T>(c: Cadena, mensajes: Msj[], controlar: (j: any) => T): Promise<T> {
  return recorrer(c, async (m) => {
    const r = await pedir(m, mensajes, { temperature: 0.3, response_format: { type: 'json_object' } }, c === 'plan' ? 110_000 : 90_000)
    revisar(r)
    const j: any = await r.json()
    return controlar(sacarJson(j.choices?.[0]?.message?.content ?? ''))
  })
}
/** Responde de a poco, en texto plano. */
export function fluir(c: Cadena, mensajes: Msj[]): Promise<ReadableStream<Uint8Array>> {
  return recorrer(c, async (m) => {
    const r = await pedir(m, mensajes, { temperature: 0.7, stream: true }, 110_000)
    revisar(r)
    if (!r.body) throw new Error('sin cuerpo')
    const de = new TextDecoder(), a = new TextEncoder()
    const lector = r.body.getReader()
    let resto = ''
    /** Lee hasta tener texto que mostrar. null: terminó. */
    const siguiente = async (): Promise<string | null> => {
      for (;;) {
        const { done, value } = await lector.read()
        resto += done ? '\n' : de.decode(value, { stream: true })
        const lineas = resto.split('\n')
        resto = done ? '' : lineas.pop()!
        let t = ''
        for (const l of lineas) {
          if (!l.startsWith('data:') || l.includes('[DONE]')) continue
          try { t += JSON.parse(l.slice(5)).choices?.[0]?.delta?.content ?? '' } catch { /* línea a medias */ }
        }
        if (t) return t
        if (done) return null
      }
    }
    // Se espera la primera palabra antes de contestar: si este modelo no dice nada, todavía se puede probar otro.
    const primera = await siguiente()
    if (!primera) throw new Error('vino vacío')
    return new ReadableStream<Uint8Array>({
      start(k) { k.enqueue(a.encode(primera)) },
      async pull(k) { try { const t = await siguiente(); if (t === null) k.close(); else k.enqueue(a.encode(t)) } catch (e) { k.error(e) } },
      cancel() { void lector.cancel() },
    })
  })
}
/** `espanol`: el dictado de ella. Un video puede venir en cualquier idioma. */
export async function oir(audio: Blob, nombre: string, espanol = true): Promise<string> {
  const f = new FormData()
  f.append('file', audio, nombre); f.append('model', 'whisper'); if (espanol) f.append('language', 'es')
  const r = await fetch(`${base()}/audio/transcriptions`, { method: 'POST', headers: { authorization: `Bearer ${clave()}` }, body: f, signal: AbortSignal.timeout(60_000) })
  if (r.status === 401) throw new Falla(401, 'La clave de NaN no vale.')
  if (!r.ok) throw new Falla(502, 'No pude escuchar el audio. Probá de nuevo.')
  return String(((await r.json()) as any).text ?? '').trim()
}

let ultimo = { es: '', hasta: 0 }
/** «si», «falta la clave», «clave rechazada» o «sin respuesta». Se recuerda un minuto. */
export async function conectado(): Promise<string> {
  if (!process.env.NAN_API_KEY?.trim()) return 'falta la clave'
  if (ultimo.hasta > Date.now()) return ultimo.es
  let es = 'sin respuesta'
  try {
    const r = await fetch(`${base()}/models`, { headers: { authorization: `Bearer ${clave()}` }, signal: AbortSignal.timeout(10_000) })
    es = r.ok ? 'si' : r.status === 401 || r.status === 403 ? 'clave rechazada' : 'sin respuesta'
  } catch {}
  ultimo = { es, hasta: Date.now() + 60_000 }
  return es
}
