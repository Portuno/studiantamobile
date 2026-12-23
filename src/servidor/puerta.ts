/** Solo pasa quien tiene sesión de Studianta: si no, cualquiera gastaría los créditos de NaN. */
import { SUPABASE_ANON, SUPABASE_URL } from '@/lib/config'
import { Falla } from './nan'

const vistos = new Map<string, { id: string; hasta: number }>()
const usos = new Map<string, number[]>()
const POR_HORA = { ia: 60, enlace: 200 }
export async function quien(req: Request, para: keyof typeof POR_HORA = 'ia'): Promise<string> {
  const t = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!t) throw new Falla(401, 'Entrá a tu cuenta para hablar con el Oráculo.')
  let v = vistos.get(t)
  if (!v || v.hasta < Date.now()) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON, authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(10_000) })
    if (!r.ok) throw new Falla(401, 'Tu sesión venció. Volvé a entrar.')
    v = { id: ((await r.json()) as any).id, hasta: Date.now() + 5 * 60_000 }
    if (vistos.size > 500) vistos.clear()
    vistos.set(t, v)
  }
  const hora = Date.now() - 3_600_000
  const mios = (usos.get(para + v.id) ?? []).filter((x) => x > hora)
  if (mios.length >= POR_HORA[para]) throw new Falla(429, 'Mucho por hoy en tan poco tiempo. Descansá un rato y seguimos.')
  mios.push(Date.now())
  usos.set(para + v.id, mios)
  return v.id
}
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST, OPTIONS' }
export const permiso = () => new Response(null, { status: 204, headers: CORS })
export const bien = (j: unknown) => Response.json(j, { headers: CORS })
export const corriente = (s: ReadableStream) => new Response(s, { headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
export function mal(e: any) {
  const f = e instanceof Falla ? e : new Falla(500, 'Algo salió mal. Probá de nuevo.')
  if (!(e instanceof Falla)) console.error('[ia]', e?.message ?? e)
  // Un 401 de NaN es problema del servidor, no de la sesión de ella.
  const codigo = f.message.includes('NaN') && f.codigo === 401 ? 503 : f.codigo
  return Response.json({ error: f.message }, { status: codigo, headers: CORS })
}
