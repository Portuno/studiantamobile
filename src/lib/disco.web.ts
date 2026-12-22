const P = 'studianta:'
const hay = typeof localStorage !== 'undefined'
export const leer = (k: string): string | null => (hay ? localStorage.getItem(P + k) : null)
export const guardar = (k: string, v: string) => { if (hay) try { localStorage.setItem(P + k, v) } catch {} }
export const quitar = (k: string) => { if (hay) localStorage.removeItem(P + k) }
export const conservar = (uri: string, _nombre: string): string => uri
export async function bytesDe(uri: string): Promise<Uint8Array> { return new Uint8Array(await (await fetch(uri)).arrayBuffer()) }
export function escribirSalida(nombre: string, texto: string): string {
  const u = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = u; a.download = nombre; a.click()
  return u
}
