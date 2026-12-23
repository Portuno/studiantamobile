/** Guardar y leer texto en el teléfono (carpeta privada de la app). En la web, disco.web.ts. */
import { Directory, File, Paths } from 'expo-file-system'
const dir = new Directory(Paths.document, 'studianta')
const archivo = (k: string) => new File(dir, `${k}.json`)
export function leer(k: string): string | null {
  try { const f = archivo(k); return f.exists ? f.textSync() : null } catch { return null }
}
export function guardar(k: string, v: string) {
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  const f = archivo(k)
  if (!f.exists) f.create()
  f.writeSync(v)
}
export function quitar(k: string) { try { const f = archivo(k); if (f.exists) f.delete() } catch {} }
/** Trae una foto elegida (que el sistema puede borrar) a la carpeta de la app. */
export function conservar(uri: string, nombre: string): string {
  const fotos = new Directory(Paths.document, 'fotos')
  if (!fotos.exists) fotos.create({ intermediates: true, idempotent: true })
  const destino = new File(fotos, nombre)
  if (destino.exists) destino.delete()
  new File(uri).copySync(destino)
  return destino.uri
}
/** Fotos y videos del álbum: se guardan por nombre, porque en iPhone la carpeta cambia de lugar con cada versión. */
const medio = (nombre: string) => new File(new Directory(Paths.document, 'fotos'), nombre)
export async function guardarMedio(uri: string, nombre: string) { conservar(uri, nombre) }
export function rutaMedio(nombre: string): string | null { try { const f = medio(nombre); return f.exists ? f.uri : null } catch { return null } }
export async function abrirMedio(nombre: string): Promise<string | null> { return rutaMedio(nombre) }
export function quitarMedio(nombre: string) { try { const f = medio(nombre); if (f.exists) f.delete() } catch {} }
export async function bytesMedio(nombre: string): Promise<Uint8Array | null> { return rutaMedio(nombre) ? medio(nombre).bytes() : null }
export async function bytesDe(uri: string): Promise<Uint8Array> { return new File(uri).bytes() }
/** Borra las fotos y videos que ya no usa nadie. `usa` dice si un archivo sigue nombrado en algún lado. */
export async function limpiarMedios(usa: (nombre: string) => boolean) {
  try {
    const dir = new Directory(Paths.document, 'fotos')
    if (dir.exists) for (const f of dir.list()) if (f instanceof File && !usa(f.name)) f.delete()
  } catch {}
}
export function escribirBytes(nombre: string, b: Uint8Array): string {
  const f = new File(Paths.cache, nombre)
  if (f.exists) f.delete()
  f.create(); f.writeSync(b)
  return f.uri
}
export function escribirSalida(nombre: string, texto: string): string {
  const f = new File(Paths.cache, nombre)
  if (f.exists) f.delete()
  f.create(); f.writeSync(texto)
  return f.uri
}
