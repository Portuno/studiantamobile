/** Fotos, videos y enlaces del álbum: elegir, achicar, guardar y mostrar. */
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { createVideoPlayer } from 'expo-video'
import { fetch as fetchExpo } from 'expo/fetch'
import { decir } from '@/ui/piezas'
import { agregar, cambiar, uid } from './almacen'
import { momento } from './album'
import * as disco from './disco'
import { sitioDe, traerEnlace, type Lectura } from './enlaces'
import { pedirEnlace } from './ia'
import { firmar } from './nube'
import type { Recuerdo } from './tipos'

const LADO = 1600
export type Elegido = { uri: string; clase: 'foto' | 'video'; ancho: number; alto: number; segs?: number }
export async function elegirVarios(de: 'camara' | 'galeria'): Promise<Elegido[]> {
  if (de === 'camara' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { decir('Falta el permiso de la cámara', 'Podés darlo en los ajustes del teléfono, o elegir una foto de la galería.'); return [] }
  const r = await (de === 'camara'
    ? ImagePicker.launchCameraAsync({ mediaTypes: ['images', 'videos'], quality: 0.9, videoMaxDuration: 60 })
    : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.9, allowsMultipleSelection: true, orderedSelection: true, selectionLimit: 20 }))
  return r.canceled ? [] : r.assets.map((a) => ({ uri: a.uri, clase: a.type === 'video' || a.mimeType?.startsWith('video/') ? 'video' : 'foto', ancho: a.width, alto: a.height, segs: a.duration ? Math.round(a.duration / 1000) : undefined }))
}
async function aJpeg(img: CanvasImageSource, ancho: number, alto: number, lado: number, nombre: string): Promise<number> {
  const k = Math.min(1, lado / Math.max(ancho, alto)), c = document.createElement('canvas')
  c.width = Math.round(ancho * k); c.height = Math.round(alto * k)
  const x = c.getContext('2d')!
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height)
  await disco.guardarMedio(c.toDataURL('image/jpeg', 0.74), nombre)
  return alto / ancho
}
async function achicar(fuente: Parameters<typeof ImageManipulator.manipulate>[0], nombre: string): Promise<number> {
  if (Platform.OS === 'web') {
    // En la web lo hace el navegador: la librería va píxel por píxel y tarda varios segundos por foto.
    const img = await createImageBitmap(await (await fetch(fuente as string)).blob())
    return aJpeg(img, img.width, img.height, LADO, nombre)
  }
  let img = await ImageManipulator.manipulate(fuente).renderAsync()
  const forma = img.height / img.width
  if (Math.max(img.width, img.height) > LADO) img = await ImageManipulator.manipulate(img).resize(forma <= 1 ? { width: LADO } : { height: LADO }).renderAsync()
  const s = await img.saveAsync({ compress: 0.74, format: SaveFormat.JPEG })
  await disco.guardarMedio(s.uri, nombre)
  return forma
}
/** Un cuadro del video, para el mural. */
async function cuadro(uri: string, nombre: string): Promise<{ forma: number; segs?: number }> {
  if (Platform.OS === 'web') {
    const v = document.createElement('video')
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = uri
    await new Promise<void>((si, no) => { v.onloadeddata = () => si(); v.onerror = () => no(new Error('video')); setTimeout(() => no(new Error('tarda')), 8000) })
    await new Promise<void>((si) => { v.onseeked = () => si(); v.currentTime = Math.min(0.5, (v.duration || 1) / 2); setTimeout(si, 2000) })
    return { forma: await aJpeg(v, v.videoWidth, v.videoHeight, 900, nombre), segs: Number.isFinite(v.duration) ? Math.round(v.duration) : undefined }
  }
  const p = createVideoPlayer(uri)
  try {
    if (p.status !== 'readyToPlay') await new Promise<void>((si, no) => {
      const t = setTimeout(() => no(new Error('tarda')), 8000)
      const s = p.addListener('statusChange', ({ status }) => { if (status === 'readyToPlay' || status === 'error') { clearTimeout(t); s.remove(); status === 'error' ? no(new Error('video')) : si() } })
    })
    const [f] = await p.generateThumbnailsAsync([Math.min(0.5, (p.duration || 1) / 2)], { maxWidth: 900 })
    return { forma: await achicar(f, nombre), segs: p.duration ? Math.round(p.duration) : undefined }
  } finally { p.release() }
}
/** Guarda uno en su día. Primero el archivo, después el recuerdo: si algo falla no queda una tarjeta vacía. */
export async function guardar(x: Elegido, dia: string): Promise<Recuerdo> {
  const id = uid(), foto = `${id}.jpg`
  if (x.clase === 'foto') { const forma = await achicar(x.uri, foto); return agregar('recuerdos', { id, dia, creado: momento(dia), clase: 'foto', foto: `m:${foto}`, forma }) }
  const video = `${id}.mp4`
  await disco.guardarMedio(x.uri, video)
  const c = await cuadro(x.uri, foto).catch(() => null)
  return agregar('recuerdos', { id, dia, creado: momento(dia), clase: 'video', video: `m:${video}`, foto: c ? `m:${foto}` : undefined, forma: c?.forma ?? (x.ancho ? x.alto / x.ancho : 1), segs: c?.segs ?? x.segs })
}
const leidos = new Map<string, Promise<Lectura & { foto?: string }>>()
/** Lo que hay en un enlace. Se recuerda mientras la app está abierta: la tarjeta y la ficha leen lo mismo. */
export function leer(url: string): Promise<Lectura & { foto?: string }> {
  let p = leidos.get(url)
  if (!p) {
    p = Platform.OS === 'web' ? pedirEnlace(url) : traerEnlace(url, fetchExpo as any)
    leidos.set(url, p)
    // Si no se pudo, la próxima se vuelve a intentar.
    p.then((x) => { if (!x.titulo && !x.texto) leidos.delete(url) }, () => leidos.delete(url))
    if (leidos.size > 30) leidos.delete(leidos.keys().next().value!)
  }
  return p
}
/** Guarda el enlace al instante y después le busca nombre e imagen. */
export function guardarEnlace(url: string, dia: string): Recuerdo {
  const r = agregar('recuerdos', { dia, creado: momento(dia), clase: 'enlace', url, titulo: '', sitio: sitioDe(url) })
  void (async () => {
    try {
      const e = await leer(url)
      const x: Partial<Recuerdo> = { titulo: e.titulo, sitio: e.sitio || r.sitio }
      const img = (e as any).foto ?? e.imagen
      if (img) try { x.forma = await achicar(await bajar(img, r.id), `${r.id}.jpg`); x.foto = `m:${r.id}.jpg` } catch { /* queda sin imagen */ }
      if (x.titulo || x.foto) cambiar('recuerdos', r.id, x)
    } catch { /* sin señal queda el enlace solo */ }
  })()
  return r
}
/** Trae la imagen al teléfono: las direcciones de estas páginas vencen. */
async function bajar(u: string, id: string): Promise<string> {
  if (Platform.OS === 'web') return u
  const r = await fetchExpo(u)
  if (!r.ok) throw new Error('imagen')
  return disco.escribirBytes(`${id}.img`, new Uint8Array(await r.arrayBuffer()))
}
/** De dónde se lee una foto o un video: el teléfono, la web o el cubo privado. null mientras se busca o si no está. */
export function usarMedio(ref?: string, ruta?: string): string | null {
  const nombre = ref?.startsWith('m:') ? ref.slice(2) : null
  const ya = nombre ? disco.rutaMedio(nombre) : ref ?? null
  const [u, setU] = useState<string | null>(null)
  useEffect(() => {
    if (ya) return
    let vivo = true
    setU(null)
    void (async () => { const x = (nombre ? await disco.abrirMedio(nombre).catch(() => null) : null) ?? (ruta ? await firmar(ruta).catch(() => null) : null); if (vivo) setU(x) })()
    return () => { vivo = false }
  }, [ya, nombre, ruta])
  return ya ?? u
}
