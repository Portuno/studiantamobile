const P = 'studianta:'
const hay = typeof localStorage !== 'undefined'
export const leer = (k: string): string | null => (hay ? localStorage.getItem(P + k) : null)
export const guardar = (k: string, v: string) => { if (hay) try { localStorage.setItem(P + k, v) } catch {} }
export const quitar = (k: string) => { if (hay) localStorage.removeItem(P + k) }
export const conservar = (uri: string, _nombre: string): string => uri
/** En la web, fotos y videos van a IndexedDB: localStorage se llena con unas pocas. */
let base: Promise<IDBDatabase> | null = null
const abrirBase = () => (base ??= new Promise((si, no) => { const r = indexedDB.open('studianta', 1); r.onupgradeneeded = () => r.result.createObjectStore('medios'); r.onsuccess = () => si(r.result); r.onerror = () => { base = null; no(r.error) } }))
async function pedir<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await abrirBase()
  return new Promise((si, no) => { const t = d.transaction('medios', modo); const r = f(t.objectStore('medios')); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error) })
}
const abiertos = new Map<string, string>()
export async function guardarMedio(uri: string, nombre: string) { const b = await (await fetch(uri)).blob(); await pedir('readwrite', (s) => s.put(b, nombre)) }
export const rutaMedio = (nombre: string): string | null => abiertos.get(nombre) ?? null
export async function abrirMedio(nombre: string): Promise<string | null> {
  const ya = abiertos.get(nombre)
  if (ya) return ya
  const b = (await pedir('readonly', (s) => s.get(nombre))) as Blob | undefined
  if (!b) return null
  const u = abiertos.get(nombre) ?? URL.createObjectURL(b)
  abiertos.set(nombre, u)
  return u
}
export function quitarMedio(nombre: string) { const u = abiertos.get(nombre); if (u) URL.revokeObjectURL(u); abiertos.delete(nombre); void pedir('readwrite', (s) => s.delete(nombre)).catch(() => {}) }
export async function bytesMedio(nombre: string): Promise<Uint8Array | null> { const b = (await pedir('readonly', (s) => s.get(nombre))) as Blob | undefined; return b ? new Uint8Array(await b.arrayBuffer()) : null }
export async function bytesDe(uri: string): Promise<Uint8Array> { return new Uint8Array(await (await fetch(uri)).arrayBuffer()) }
export async function limpiarMedios(usa: (nombre: string) => boolean) { try { for (const k of await pedir('readonly', (s) => s.getAllKeys())) if (!usa(String(k))) quitarMedio(String(k)) } catch {} }
export const escribirBytes = (_nombre: string, b: Uint8Array): string => URL.createObjectURL(new Blob([b as any]))
export function escribirSalida(nombre: string, texto: string): string {
  const u = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = u; a.download = nombre; a.click()
  return u
}
