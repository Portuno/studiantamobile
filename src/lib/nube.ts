/** La sincronización con Supabase: sube lo que cambió, trae lo nuevo. Sin sesión no hace nada y la app anda igual. */
import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { avisarA, limpiar, poner, ver, vacio } from './almacen'
import { abrir, aB64, cerrar, claveDeContrasena, claveDeUsuario, deB64, pareceCifrado } from './cifrado'
import * as disco from './disco'
import { aFila, CIFRADAS, deFila, juntar, TABLA } from './filas'
import { supabase } from './supabase'
import type { Coleccion, Recuerdo, Registro } from './tipos'

export type EstadoNube = { correo: string | null; id: string | null; fase: 'quieta' | 'subiendo' | 'error'; error?: string; ultima?: number; /** La base ya tiene las tablas del álbum (supabase/album.sql). */ album?: boolean }
let nube: EstadoNube = { correo: null, id: null, fase: 'quieta' }
const oyentes = new Set<() => void>()
const pon = (x: Partial<EstadoNube>) => { nube = { ...nube, ...x }; oyentes.forEach((f) => f()) }
export const usarNube = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f) } }, () => nube, () => nube)
export const verNube = () => nube

// ── cifrado ─────────────────────────────────────────────────────────────
/** null: no tiene cifrado puesto. 'no': lo tiene y no se pudo abrir (entonces no se sube nada de lo cifrado). */
let llave: Uint8Array | null | 'no' = null
async function buscarLlave(id: string) {
  const { data, error } = await supabase.from('user_encryption_keys').select('*').eq('user_id', id).maybeSingle()
  if (error) throw error
  if (!data?.encryption_password_configured || !data.encrypted_password) { llave = null; return }
  const nombre = `llave-${id}`
  const sello = String(data.encrypted_password).slice(0, 24)
  try {
    if (Platform.OS !== 'web') {
      const g = await SecureStore.getItemAsync(nombre)
      if (g?.startsWith(sello + '|')) { llave = deB64(g.slice(sello.length + 1)); return }
    }
    const contrasena = abrir(data.encrypted_password, await claveDeUsuario(id))
    llave = await claveDeContrasena(contrasena, data.salt)
    if (Platform.OS !== 'web') await SecureStore.setItemAsync(nombre, `${sello}|${aB64(llave)}`)
  } catch { llave = 'no' }
}
const cierra = (v: any): any => {
  if (!(llave instanceof Uint8Array) || !v) return v
  const k = llave
  if (Array.isArray(v)) return v.map(cierra)
  return cerrar(String(v), k, Crypto.getRandomBytes(12))
}
function abre(v: any): { v: any; mal: boolean } {
  if (Array.isArray(v)) { const xs = v.map(abre); return { v: xs.map((x) => x.v), mal: xs.some((x) => x.mal) } }
  if (typeof v !== 'string' || !pareceCifrado(v)) return { v, mal: false }
  if (!(llave instanceof Uint8Array)) return { v, mal: llave === 'no' }
  try { return { v: abrir(v, llave), mal: false } } catch { return { v, mal: true } }
}

// ── fotos ───────────────────────────────────────────────────────────────
const enNube = (u: string) => /^https?:/.test(u) || pareceCifrado(u) || (Platform.OS !== 'web' && u.startsWith('data:'))
async function subirFoto(cubo: string, ruta: string, uri: string): Promise<string> {
  const { error } = await supabase.storage.from(cubo).upload(ruta, await disco.bytesDe(uri), { contentType: 'image/jpeg', upsert: true, cacheControl: '3600' })
  if (error) throw error
  return supabase.storage.from(cubo).getPublicUrl(ruta).data.publicUrl
}

// ── subir y traer ───────────────────────────────────────────────────────
const COLECCIONES: Coleccion[] = ['asignaturas', 'eventos', 'diario', 'movimientos', 'comidas', 'metas', 'recuerdos', 'cofres']
const TOPE = 1000
/** Lo que entra en el cubo del álbum; un video más pesado queda solo en el teléfono. */
const PESO = 45_000_000

/** Las columnas de las fichas (supabase/fichas.sql). Sin ellas, la ficha queda en el teléfono y el resto del álbum sube igual. */
let conFichas = false
/** ¿Están las tablas del álbum? Mientras no estén, el álbum vive en el teléfono y lo demás sincroniza igual. */
async function hayAlbum(): Promise<boolean> {
  const f = await supabase.from(TABLA.recuerdos).select('id,card,ask').limit(1)
  conFichas = !f.error
  if (conFichas) return true
  const { error } = await supabase.from(TABLA.recuerdos).select('id').limit(1)
  if (error && !['PGRST205', '42P01'].includes(error.code)) throw error
  return !error
}
/** Sube la foto y el video de un recuerdo al cubo privado. */
async function subirMedios(id: string, r: Recuerdo): Promise<Recuerdo> {
  const out = { ...r }
  for (const [local, ruta, ext, tipo] of [['foto', 'rutaFoto', 'jpg', 'image/jpeg'], ['video', 'rutaVideo', 'mp4', 'video/mp4']] as const) {
    const m = r[local]
    if (!m?.startsWith('m:') || r[ruta]) continue
    const b = await disco.bytesMedio(m.slice(2))
    if (!b || b.length > PESO) continue
    const donde = `${id}/${r.id}.${ext}`
    const { error } = await supabase.storage.from('memories').upload(donde, b, { contentType: tipo, upsert: true })
    if (error) throw error
    out[ruta] = donde
  }
  return out
}
const firmadas = new Map<string, { u: string; hasta: number }>()
/** Una dirección que vence, para ver una foto del cubo privado en otro teléfono. */
export async function firmar(ruta: string): Promise<string | null> {
  const f = firmadas.get(ruta)
  if (f && f.hasta > Date.now()) return f.u
  const { data } = await supabase.storage.from('memories').createSignedUrl(ruta, 3600)
  if (!data) return null
  firmadas.set(ruta, { u: data.signedUrl, hasta: Date.now() + 50 * 60_000 })
  return data.signedUrl
}

async function tablero(id: string): Promise<string> {
  const { data, error } = await supabase.from('vision_boards').select('id').eq('user_id', id).order('created_at', { ascending: true }).limit(1)
  if (error) throw error
  if (data?.[0]) return data[0].id
  const r = await supabase.from('vision_boards').insert({ user_id: id, title: 'Mis metas' }).select('id').single()
  if (r.error) throw r.error
  return r.data.id
}
async function subir(c: Coleccion, id: string) {
  const tabla = TABLA[c]
  const idos = ver().borrados[c] ?? []
  if (idos.length) {
    if (c === 'recuerdos') { const { error } = await supabase.storage.from('memories').remove(idos.flatMap((x) => [`${id}/${x}.jpg`, `${id}/${x}.mp4`])); if (error) throw error }
    const { error } = await supabase.from(tabla).delete().in('id', idos)
    if (error) throw error
    poner({ borrados: { ...ver().borrados, [c]: (ver().borrados[c] ?? []).filter((x) => !idos.includes(x)) } })
  }
  for (const r of (ver()[c] as Registro[]).filter((x) => x._sucio && !x._cerrado)) {
    if (CIFRADAS[c] && llave === 'no') continue
    let reg: any = r
    if (c === 'diario' && reg.photos?.some((u: string) => !enNube(u))) {
      reg = { ...reg, photos: await Promise.all(reg.photos.map((u: string, i: number) => (enNube(u) ? u : subirFoto('journal-photos', `${id}/${r.id}/${r.id}_${i}.jpg`, u)))) }
    }
    if (c === 'metas' && reg.imageUrl && !enNube(reg.imageUrl)) reg = { ...reg, imageUrl: await subirFoto('vision-board-images', `${id}/${ver().tablero}/${r.id}.jpg`, reg.imageUrl) }
    if (c === 'recuerdos') reg = await subirMedios(id, reg)
    const fila = aFila[c](reg)
    if (c === 'recuerdos' && !conFichas) { delete fila.card; delete fila.ask }
    for (const col of CIFRADAS[c] ?? []) if (col in fila) fila[col] = cierra(fila[col])
    const dueno = c === 'metas' ? { board_id: ver().tablero } : { user_id: id }
    const q = r._nube
      ? supabase.from(tabla).update(fila).eq('id', r.id)
      : supabase.from(tabla).upsert({ id: r.id, ...dueno, ...fila }, { onConflict: 'id' })
    const { error } = await q
    if (error) throw new Error(`${tabla}: ${error.message}`)
    // Si cambió mientras subía, sigue pendiente. Las fotos ya subidas quedan con su dirección nueva.
    poner({ [c]: (ver()[c] as any[]).map((x) => (x.id !== r.id ? x : x._v === r._v ? { ...x, ...(c === 'diario' ? { photos: reg.photos } : c === 'metas' ? { imageUrl: reg.imageUrl } : c === 'recuerdos' ? { rutaFoto: reg.rutaFoto, rutaVideo: reg.rutaVideo } : {}), _sucio: false, _nube: true } : { ...x, _nube: true })) } as any)
  }
}
async function traer(c: Coleccion, id: string) {
  let q = supabase.from(TABLA[c]).select('*').limit(TOPE)
  q = c === 'metas' ? q.eq('board_id', ver().tablero!).neq('status', 'archivado').order('sort_order') : q.eq('user_id', id).order(c === 'asignaturas' || c === 'cofres' ? 'created_at' : 'date', { ascending: false })
  const { data, error } = await q
  if (error) throw new Error(`${TABLA[c]}: ${error.message}`)
  const filas = (data ?? []).map((f: any) => {
    let mal = false
    const g = { ...f }
    for (const col of CIFRADAS[c] ?? []) if (g[col]) { const a = abre(g[col]); g[col] = a.v; mal ||= a.mal }
    const r = deFila[c](g)
    return mal ? { ...r, _cerrado: true } : r
  })
  let junto = juntar(ver()[c] as any[], filas, ver().borrados[c] ?? [], filas.length < TOPE)
  if (c === 'recuerdos') { const mios = new Map(ver().recuerdos.map((r) => [r.id, r])); junto = junto.map((r) => { const m = mios.get(r.id); if (!m) return r
    // Una ficha que la nube todavía no tiene no se pierde; en cuanto haya lugar, sube.
    const falta = (m.ficha && !r.ficha) || (m.pedido && !r.pedido)
    return { ...r, foto: m.foto, video: m.video, porHacer: m.porHacer, ...(falta ? { ficha: r.ficha ?? m.ficha, pedido: r.pedido ?? m.pedido, _sucio: conFichas || r._sucio } : {}) } }) }
  poner({ [c]: junto } as any)
}
async function perfil(id: string, correo: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  const p = ver().perfil
  if (!data) {
    const r = await supabase.from('profiles').insert({ id, email: correo, full_name: p.nombre, career: p.carrera || null, institution: p.institucion || null, currency: p.moneda, onboarding_completed: true })
    if (r.error) throw r.error
    return
  }
  poner({ perfil: { nombre: data.full_name || p.nombre, carrera: data.career || p.carrera, institucion: data.institution || p.institucion, moneda: data.currency || p.moneda, bienvenida: p.bienvenida } })
}
export async function guardarPerfil() {
  if (!nube.id) return
  const p = ver().perfil
  const { error } = await supabase.from('profiles').update({ full_name: p.nombre, career: p.carrera || null, institution: p.institucion || null, currency: p.moneda }).eq('id', nube.id)
  if (error) pon({ fase: 'error', error: error.message })
}

let corriendo: Promise<void> | null = null
let otra = false
export function sincronizar(): Promise<void> {
  if (corriendo) { otra = true; return corriendo }
  corriendo = (async () => {
    const id = nube.id
    if (!id) return
    pon({ fase: 'subiendo', error: undefined })
    const fallas: string[] = []
    try {
      await buscarLlave(id)
      if (!ver().tablero && ver().metas.length) poner({ tablero: await tablero(id) })
      else if (!ver().tablero) {
        const { data } = await supabase.from('vision_boards').select('id').eq('user_id', id).order('created_at', { ascending: true }).limit(1)
        if (data?.[0]) poner({ tablero: data[0].id })
      }
      const album = await hayAlbum()
      pon({ album })
      // Cada colección por su lado: si una falla, las demás igual llegan.
      await Promise.all(COLECCIONES.map(async (c) => {
        if (c === 'metas' && !ver().tablero) return
        if ((c === 'recuerdos' || c === 'cofres') && !album) return
        try { await subir(c, id); if (nube.id === id) await traer(c, id) } catch (e: any) { fallas.push(e?.message ?? String(e)) }
      }))
    } catch (e: any) { fallas.push(e?.message ?? String(e)) }
    pon(fallas.length ? { fase: 'error', error: fallas[0] } : { fase: 'quieta', ultima: Date.now() })
  })().finally(() => { corriendo = null; if (otra) { otra = false; void sincronizar() } })
  return corriendo
}
let reloj: ReturnType<typeof setTimeout> | null = null
avisarA(() => { if (!nube.id) return; if (reloj) clearTimeout(reloj); reloj = setTimeout(() => void sincronizar(), 2500) })

async function entro(u: { id: string; email?: string }) {
  if (nube.id === u.id) return
  // Los datos de otra cuenta no se mezclan ni se suben a esta.
  if (ver().duena && ver().duena !== u.id) { poner({ ...vacio(), ajustes: ver().ajustes }); limpiar() }
  poner({ duena: u.id })
  pon({ id: u.id, correo: u.email ?? '' })
  try { await perfil(u.id, u.email ?? '') } catch (e: any) { pon({ fase: 'error', error: e?.message }) }
  void sincronizar()
}
export async function arrancarNube() {
  supabase.auth.onAuthStateChange((ev, s) => {
    // Fuera del aviso: Supabase se traba si se lo llama desde adentro.
    if (ev === 'SIGNED_OUT') pon({ id: null, correo: null, fase: 'quieta', error: undefined })
    else if (s?.user) setTimeout(() => void entro(s.user), 0)
  })
  const { data } = await supabase.auth.getSession()
  if (data.session?.user) await entro(data.session.user)
}
export async function salir(olvidar: boolean) {
  if (olvidar && nube.id) { await sincronizar(); if (nube.fase === 'error') throw new Error('Quedó algo sin subir. Probá con señal antes de salir.') }
  const id = nube.id
  await supabase.auth.signOut({ scope: 'local' })
  if (Platform.OS !== 'web' && id) await SecureStore.deleteItemAsync(`llave-${id}`)
  llave = null
  if (olvidar) { poner({ ...vacio(), ajustes: ver().ajustes }); limpiar() }
}
