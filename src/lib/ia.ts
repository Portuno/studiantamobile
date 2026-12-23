/** Hablar con el servidor de Studianta (que habla con NaN). */
import { Platform } from 'react-native'
import { fetch as fetchExpo } from 'expo/fetch'
import { API } from './config'
import type { Lectura } from './enlaces'
import { supabase } from './supabase'
import * as disco from './disco'

const base = () => (Platform.OS === 'web' ? '' : API)
export class SinCuenta extends Error { constructor() { super('Para usar el Oráculo hace falta entrar con tu cuenta.') } }
async function cabeceras(tipo: string) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new SinCuenta()
  return { authorization: `Bearer ${data.session.access_token}`, 'content-type': tipo }
}
async function llamar(ruta: string, cuerpo: any, tipo: string, senal?: AbortSignal) {
  const h = await cabeceras(tipo)
  let r: any
  try { r = await fetchExpo(base() + ruta, { method: 'POST', headers: h, body: cuerpo, signal: senal }) } catch (e: any) {
    if (senal?.aborted) throw e
    throw new Error('No hay conexión. Tus cosas siguen guardadas en el teléfono.')
  }
  if (!r.ok) {
    let m = ''
    try { m = (await r.json()).error } catch {}
    throw new Error(m || 'El Oráculo no está disponible ahora. Probá en un ratito.')
  }
  return r
}
export async function pedir<T = any>(tarea: string, datos: object): Promise<T> {
  return (await llamar('/api/ia', JSON.stringify({ tarea, datos }), 'application/json')).json()
}
export async function pedirEnlace(url: string): Promise<Lectura & { foto?: string }> { return (await llamar('/api/enlace', JSON.stringify({ url }), 'application/json')).json() }
export async function conversar(datos: object, alLlegar: (todo: string) => void, senal?: AbortSignal): Promise<string> {
  const r = await llamar('/api/ia', JSON.stringify({ tarea: 'oraculo', datos }), 'application/json', senal)
  const lector = r.body?.getReader()
  if (!lector) { const t = await r.text(); alLlegar(t); return t }
  const de = new TextDecoder()
  let todo = ''
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    todo += de.decode(value, { stream: true })
    alLlegar(todo)
  }
  return todo
}
/** Lo que se dice en un video guardado. */
export async function oirVideo(b: Uint8Array): Promise<string> { return (await (await llamar('/api/oido', b, 'video/mp4')).json()).texto }
export async function dictar(uri: string): Promise<string> {
  const b = await disco.bytesDe(uri)
  return (await (await llamar('/api/oido', b, Platform.OS === 'web' ? 'audio/webm' : 'audio/m4a')).json()).texto
}
