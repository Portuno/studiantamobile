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
export async function bytesDe(uri: string): Promise<Uint8Array> { return new File(uri).bytes() }
export function escribirSalida(nombre: string, texto: string): string {
  const f = new File(Paths.cache, nombre)
  if (f.exists) f.delete()
  f.create(); f.writeSync(texto)
  return f.uri
}
