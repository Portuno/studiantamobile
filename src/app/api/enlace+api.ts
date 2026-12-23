import { buscarUrl, traerEnlace } from '@/lib/enlaces'
import { Falla } from '@/servidor/nan'
import { bien, mal, permiso, quien } from '@/servidor/puerta'

/** Solo para la web: el navegador no deja leer otras páginas. El teléfono va directo y no pasa por acá. */
export const OPTIONS = permiso
export async function POST(req: Request) {
  try {
    await quien(req, 'enlace')
    let b: any
    try { b = await req.json() } catch { throw new Falla(400, 'Pedido vacío.') }
    const url = buscarUrl(String(b?.url ?? ''))
    if (!url || url.length > 2000 || !publica(url)) throw new Falla(400, 'Ese enlace no se puede leer.')
    // Los redireccionamientos se siguen de a uno, para no terminar en una dirección interna.
    const seguro = (async (u: any, o: any) => {
      for (let i = 0, x = String(u); i < 6; i++) {
        const r = await fetch(x, { ...o, redirect: 'manual' })
        const a = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null
        if (!a) { Object.defineProperty(r, 'url', { value: x }); return r }
        x = new URL(a, x).href
        if (!publica(x)) break
      }
      throw new Error('demasiadas vueltas')
    }) as typeof fetch
    const e = await traerEnlace(url, seguro)
    let foto: string | undefined
    if (e.imagen && publica(e.imagen)) try {
      const r = await seguro(e.imagen, { signal: AbortSignal.timeout(8000) }), t = r.headers.get('content-type')?.split(';')[0] ?? ''
      if (r.ok && /^image\/(jpeg|png|webp)$/.test(t) && Number(r.headers.get('content-length') ?? 0) < 4_000_000) {
        const v = new Uint8Array(await r.arrayBuffer())
        if (v.length < 4_000_000) { let s = ''; for (let i = 0; i < v.length; i += 8192) s += String.fromCharCode(...v.subarray(i, i + 8192)); foto = `data:${t};base64,${btoa(s)}` }
      }
    } catch { /* sin imagen también sirve */ }
    return bien({ ...e, foto })
  } catch (e) { return mal(e) }
}
/** Solo nombres públicos por http o https: ni números de IP ni redes internas. */
function publica(u: string) {
  const x = new URL(u), h = x.hostname.toLowerCase()
  return /^https?:$/.test(x.protocol) && !x.port && !x.username && /\.[a-z]{2,}$/.test(h) && !/(^|\.)(localhost|local|internal|lan|home|corp|test)$/.test(h)
}
