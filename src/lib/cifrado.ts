/**
 * El mismo cifrado que studianta.com (AES-GCM 256, clave PBKDF2-SHA256 de 100.000 vueltas, base64 de IV + datos): lo que se
 * escribe acá se lee en la web y al revés. Los teléfonos no traen Web Crypto, por eso va en JavaScript (noble).
 */
import { gcm } from '@noble/ciphers/aes.js'
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'

const VUELTAS = 100_000
const SAL_USUARIO = 'studianta-encryption-password-storage-salt-v1'
const utf = (s: string) => new TextEncoder().encode(s)

export const aB64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s) }
export const deB64 = (t: string) => { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b }

async function derivar(clave: string, sal: Uint8Array): Promise<Uint8Array> {
  const subtle = (globalThis as any).crypto?.subtle
  if (subtle) {
    const k = await subtle.importKey('raw', utf(clave), 'PBKDF2', false, ['deriveBits'])
    return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', salt: sal, iterations: VUELTAS, hash: 'SHA-256' }, k, 256))
  }
  return pbkdf2Async(sha256, utf(clave), sal, { c: VUELTAS, dkLen: 32, asyncTick: 12 })
}
export const claveDeUsuario = (id: string) => derivar(id, utf(SAL_USUARIO))
export const claveDeContrasena = (c: string, salB64: string) => derivar(c, deB64(salB64))

export const abrir = (texto: string, k: Uint8Array) => { const b = deB64(texto); return new TextDecoder().decode(gcm(k, b.slice(0, 12)).decrypt(b.slice(12))) }
export function cerrar(texto: string, k: Uint8Array, iv: Uint8Array) {
  const c = gcm(k, iv).encrypt(utf(texto))
  const j = new Uint8Array(12 + c.length); j.set(iv, 0); j.set(c, 12)
  return aB64(j)
}
/** La misma seña que usa la web para saber si algo viene cifrado. */
export const pareceCifrado = (t?: string | null) => !!t && t.length > 20 && t.length % 4 === 0 && /^[A-Za-z0-9+/]+=*$/.test(t)
