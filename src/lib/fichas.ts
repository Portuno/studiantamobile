/** Las fichas: de lo que ella manda, lo que le va a servir después. Se arman de a una y, si no hay señal o cuenta, esperan. */
import { useSyncExternalStore } from 'react'
import { cambiar, ver } from './almacen'
import { aB64 } from './cifrado'
import * as disco from './disco'
import { clave } from './fechas'
import { oirVideo, pedir, SinCuenta } from './ia'
import { leer } from './medios'
import type { FichaIA, Recuerdo } from './tipos'

let haciendo: string | null = null
let fallas: Record<string, string> = {}
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())
const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
/** «haciendo», el motivo por el que no se pudo, o null. */
export function usarEstadoFicha(r: Pick<Recuerdo, 'id' | 'porHacer'>): 'haciendo' | { falla: string } | null {
  const h = useSyncExternalStore(oir, () => haciendo, () => null), f = useSyncExternalStore(oir, () => fallas[r.id], () => undefined)
  return f ? { falla: f } : h === r.id || r.porHacer ? 'haciendo' : null
}
/** Pide la ficha (o la rehace con otra mirada). */
export function pedirFicha(id: string, pedido?: string) {
  const { [id]: _, ...otras } = fallas
  fallas = otras
  cambiar('recuerdos', id, { pedido: pedido?.trim() || undefined, porHacer: 1 })
  avisar()
  void armarPendientes()
}
const imagen = async (r: Recuerdo) => { const b = r.foto?.startsWith('m:') ? await disco.bytesMedio(r.foto.slice(2)) : null; return b ? `data:image/jpeg;base64,${aB64(b)}` : undefined }
async function armar(r: Recuerdo): Promise<FichaIA> {
  const base = { pedido: r.pedido, hoy: clave() }
  let fuente: FichaIA['fuente'] = 'imagen', datos: object
  if (r.clase === 'enlace') {
    const e = await leer(r.url!)
    fuente = e.fuente
    // Con poco texto, la imagen ayuda: muchas publicaciones llevan lo importante escrito en la foto.
    let img: string | undefined
    if (e.texto.length < 700) for (let i = 0; i < 8 && !img; i++) { img = await imagen(ver().recuerdos.find((x) => x.id === r.id) ?? r); if (!img) { if (!e.imagen && !e.foto) break; await new Promise((k) => setTimeout(k, 600)) } }
    datos = { sitio: e.sitio, titulo: e.titulo, autor: e.autor, texto: e.texto, fuente, imagen: img }
  } else {
    let voz = ''
    if (r.clase === 'video' && r.video?.startsWith('m:')) { const b = await disco.bytesMedio(r.video.slice(2)); if (b && b.length < 20_000_000) voz = await oirVideo(b).catch((e) => { if (e instanceof SinCuenta) throw e; return '' }) }
    if (voz.length > 12) fuente = 'voz'
    const img = await imagen(r)
    if (!img && !voz) throw new Error('Esa foto está en otro teléfono.')
    datos = { sitio: r.clase === 'video' ? 'Un video suyo' : 'Una imagen suya', titulo: r.nota, texto: voz, fuente, imagen: img }
  }
  return { ...(await pedir<Omit<FichaIA, 'fuente' | 'hecha'>>('ficha', { ...base, ...datos })), fuente, hecha: new Date().toISOString() }
}
let andando = false
export async function armarPendientes() {
  if (andando) return
  andando = true
  try {
    for (;;) {
      const r = ver().recuerdos.find((x) => x.porHacer && !x._cerrado && !fallas[x.id])
      if (!r) return
      haciendo = r.id; avisar()
      try {
        const ficha = await armar(r), ya = ver().recuerdos.find((x) => x.id === r.id)
        // Si mientras tanto pidió otra cosa, esa manda y se hace de nuevo.
        if (ya && ya.pedido === r.pedido) cambiar('recuerdos', r.id, { ficha, porHacer: undefined })
      } catch (e: any) {
        const n = r.porHacer ?? 1
        fallas = { ...fallas, [r.id]: e?.message ?? 'No se pudo armar la ficha.' }
        if (e instanceof SinCuenta) return // espera a que entre
        cambiar('recuerdos', r.id, { porHacer: n >= 3 ? undefined : n + 1 })
      } finally { haciendo = null; avisar() }
    }
  } finally { andando = false }
}
/** Al volver a la app: lo que falló por falta de señal o de cuenta se intenta otra vez. */
export function reintentar() {
  const f = Object.keys(fallas).filter((id) => ver().recuerdos.some((r) => r.id === id && r.porHacer))
  if (f.length) { fallas = Object.fromEntries(Object.entries(fallas).filter(([k]) => !f.includes(k))); avisar() }
  void armarPendientes()
}
