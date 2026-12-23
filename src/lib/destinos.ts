/** Studianta entre los destinos sugeridos al compartir, y el enlace recién copiado. Solo Android; en lo demás no hace nada. */
import { Platform } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import { buscarUrl } from './enlaces'
import type { Cofre } from './tipos'

type Nativo = { publicar(xs: { id: string; nombre: string }[]): void; destino(): string | null; usado(id: string): void; copiado(): number; pegar(): string }
const nativo = Platform.OS === 'android' ? requireOptionalNativeModule<Nativo>('Destinos') : null
const con = <T,>(f: (n: Nativo) => T, si: T): T => { try { return nativo ? f(nativo) : si } catch { return si } }
let antes = ''
/** Su álbum y sus últimos cofres. Android elige cuáles muestra y en qué orden: cuanto más los usa, más arriba. */
export function publicarDestinos(cofres: Cofre[]) {
  const xs = [{ id: 'album', nombre: 'Mi álbum' }, ...cofres.filter((c) => !c._cerrado && c.nombre).slice(0, 3).map((c) => ({ id: `cofre:${c.id}`, nombre: c.nombre }))]
  const k = JSON.stringify(xs)
  if (k !== antes) { antes = k; con((n) => n.publicar(xs), undefined) }
}
/** El cofre al que mandó, si eligió uno en la hoja de compartir. */
export const cofreElegido = () => con((n) => n.destino(), null)?.match(/^cofre:(.+)$/)?.[1] ?? null
export const contarUso = (cofre?: string | null) => con((n) => n.usado(cofre ? `cofre:${cofre}` : 'album'), undefined)
/** Cuándo se copió el enlace que hay en el portapapeles; 0 si no hay un enlace. No lee lo copiado. */
export const cuandoCopio = () => con((n) => n.copiado(), 0)
export const pegarEnlace = () => buscarUrl(con((n) => n.pegar(), ''))
