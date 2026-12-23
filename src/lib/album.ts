/** El álbum: cada día, sus pedacitos (fotos, videos, enlaces y lo que escribió). Todo se arma en el teléfono. */
import type { Entrada, Estado, Recuerdo } from './tipos.ts'
import { clave, deClave, diaDe, entre, sumar } from './fechas.ts'

export type Pieza = { id: string; dia: string; creado: string } & ({ clase: 'texto'; entrada: Entrada } | { clase: 'foto' | 'video' | 'enlace'; recuerdo: Recuerdo })
/** Lo que queda escrito cuando sella el día sin frase: no es una pieza. */
export const SIN_FRASE = 'Día sellado.'
export const deRecuerdo = (r: Recuerdo): Pieza => ({ id: r.id, dia: r.dia, creado: r.creado, clase: r.clase, recuerdo: r })
export const deEntrada = (d: Entrada): Pieza => ({ id: d.id, dia: diaDe(d.date), creado: d.date, clase: 'texto', entrada: d })
/** Todo lo guardado, lo último primero. */
export function piezas(e: Pick<Estado, 'recuerdos' | 'diario'>): Pieza[] {
  return [...e.recuerdos.filter((r) => !r._cerrado).map(deRecuerdo), ...e.diario.filter((d) => d.content !== SIN_FRASE || d.photos?.length).map(deEntrada)]
    .sort((a, b) => b.dia.localeCompare(a.dia) || new Date(b.creado).getTime() - new Date(a.creado).getTime())
}
export function porDia(ps: Pieza[]): Map<string, Pieza[]> {
  const m = new Map<string, Pieza[]>()
  for (const p of ps) { const v = m.get(p.dia); if (v) v.push(p); else m.set(p.dia, [p]) }
  return m
}
export type Imagen = { foto?: string; ruta?: string }
/** La foto que se muestra de una pieza. Lo que tiene candado no asoma. */
export function imagenDe(p: Pieza): Imagen | null {
  if (p.clase === 'texto') return p.entrada.isLocked || p.entrada._cerrado || !p.entrada.photos?.[0] ? null : { foto: p.entrada.photos[0] }
  return p.recuerdo.foto || p.recuerdo.rutaFoto ? { foto: p.recuerdo.foto, ruta: p.recuerdo.rutaFoto } : null
}
/** La tapa de un día: primero lo suyo, después las imágenes de enlaces. */
export function tapa(ps?: Pieza[]): Imagen | null {
  if (!ps) return null
  const orden = [...ps.filter((p) => p.clase !== 'enlace'), ...ps.filter((p) => p.clase === 'enlace')]
  for (const p of orden) { const i = imagenDe(p); if (i) return i }
  return null
}
export const formaDe = (r: Recuerdo) => Math.min(1.6, Math.max(0.62, r.forma || 1))
/** Cuánto ocupa una pieza, en anchos de columna. */
export function alto(p: Pieza): number {
  if (p.clase === 'texto') return p.entrada.isLocked || p.entrada._cerrado ? 0.45 : (imagenDe(p) ? 0.72 : 0) + 0.3 + Math.min(8, Math.ceil(p.entrada.content.length / 22)) * 0.12
  if (p.clase === 'enlace') return (imagenDe(p) ? formaDe(p.recuerdo) : 0.3) + 0.38 + (p.recuerdo.ficha ? 0.25 : 0)
  return formaDe(p.recuerdo) + (p.recuerdo.nota || p.recuerdo.ficha ? 0.22 : 0)
}
/** Reparte en dos columnas parejas, sin perder el orden. */
export function columnas(ps: Pieza[]): [Pieza[], Pieza[]] {
  const out: [Pieza[], Pieza[]] = [[], []], h = [0, 0]
  for (const p of ps) { const i = h[1] < h[0] ? 1 : 0; out[i].push(p); h[i] += alto(p) + 0.05 }
  return out
}
/** Algo de hace justo un año, seis meses, un mes o una semana. */
export function vuelve(m: Map<string, Pieza[]>, hoy: string): { texto: string; dia: string } | null {
  const atras = (meses: number) => { const d = deClave(hoy), n = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() - meses); const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(n, fin)); return clave(d) }
  const anios = [...m.keys()].filter((k) => k.slice(5) === hoy.slice(5) && k < hoy).sort()
  if (anios.length) { const n = +hoy.slice(0, 4) - +anios[0].slice(0, 4); return { texto: n === 1 ? 'Hace un año' : `Hace ${n} años`, dia: anios[0] } }
  for (const [texto, dia] of [['Hace seis meses', atras(6)], ['Hace un mes', atras(1)], ['Hace una semana', sumar(hoy, -7)]]) if (m.has(dia)) return { texto, dia }
  return null
}
export const PREGUNTAS = [
  'Si mañana pudieras hacer una sola cosa, ¿cuál sería?', '¿Qué te hizo reír hoy?', '¿Qué aprendiste hoy que no sabías ayer?', '¿Qué canción sonó en tu cabeza todo el día?', '¿Qué hiciste hoy solo por vos?',
  '¿Quién te hizo bien esta semana?', '¿Qué te gustaría recordar de hoy dentro de un año?', '¿Qué te está costando y qué te ayudaría?', '¿Cuál fue el mejor momento del día?', '¿De qué estás orgullosa y no se lo contaste a nadie?',
  '¿Qué lugar te gustaría conocer pronto?', '¿Qué comiste rico últimamente?', '¿Qué dejarías para mañana sin culpa?', '¿Qué cosa chica te cambió el humor hoy?', '¿Con quién te gustaría tomar un café esta semana?',
  '¿Qué le dirías a la vos de primer año?', '¿Qué hábito te está haciendo bien?', '¿Qué te da miedo y hacés igual?', '¿Qué te gustaría decirle a alguien?', '¿Cómo es tu día perfecto, de la mañana a la noche?',
  '¿Qué ropa te hizo sentir bien últimamente?', '¿Qué estás esperando con ganas?', '¿Qué libro, serie o peli te quedó dando vueltas?', '¿Qué soltarías este mes?', '¿Dónde te sentís más vos?',
  '¿Qué te pidió el cuerpo hoy?', '¿Qué fue más fácil de lo que pensabas?', '¿Qué consejo te darías si fueras tu amiga?', '¿Qué querés que pase antes de fin de mes?', '¿Qué cosa linda viste hoy?',
]
export const preguntaDe = (k: string) => PREGUNTAS[(((entre('2026-01-01', k) * 7) % PREGUNTAS.length) + PREGUNTAS.length) % PREGUNTAS.length]
export const contestada = (e: Pick<Estado, 'diario'>, k: string) => e.diario.some((d) => diaDe(d.date) === k && d.content.startsWith(`**${preguntaDe(k)}**`))
export const IDEAS_COFRES = ['Citas conmigo', 'Querida yo del futuro', 'Lugares para volver', 'Canciones de este año', 'Looks', 'Lo que me hizo bien', 'Mi año en la facu', 'Recetas']
/** Un momento dentro de un día, con la hora de ahora: para guardar cosas en un día que ya pasó. */
export function momento(dia: string, ahora = new Date()): string {
  if (dia === clave(ahora)) return ahora.toISOString()
  const d = deClave(dia); d.setHours(ahora.getHours(), ahora.getMinutes(), ahora.getSeconds(), ahora.getMilliseconds())
  return d.toISOString()
}
