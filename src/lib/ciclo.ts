import type { Ciclo } from './tipos.ts'
import { entre, sumar } from './fechas.ts'

export type Fase = 'menstrual' | 'folicular' | 'ovulatoria' | 'lutea'
export const FASES: Record<Fase, { nombre: string; animo: string }> = {
  menstrual: { nombre: 'Menstrual', animo: 'Bajá un cambio: repasar rinde más que empezar algo nuevo.' },
  folicular: { nombre: 'Folicular', animo: 'La energía suele ir en subida: buen momento para temas nuevos.' },
  ovulatoria: { nombre: 'Ovulatoria', animo: 'Suele ser el pico de energía: orales, grupos y exposiciones.' },
  lutea: { nombre: 'Lútea', animo: 'Ideal para cerrar, ordenar y resumir. Dormí un poco más si podés.' },
}

/** Los comienzos de período: un día con sangrado sin sangrado en los dos días anteriores. */
export function comienzos(c: Ciclo): string[] {
  const con = Object.keys(c.dias).filter((k) => c.dias[k].sangrado).sort()
  return con.filter((k, i) => i === 0 || entre(con[i - 1], k) > 2)
}
/** Promedio de los últimos seis ciclos anotados; sin dos comienzos, lo que ella dijo. */
export function duracionMedia(c: Ciclo): number {
  const ini = comienzos(c)
  const largos = ini.slice(1).map((k, i) => entre(ini[i], k)).filter((n) => n >= 18 && n <= 50).slice(-6)
  return largos.length ? Math.round(largos.reduce((a, b) => a + b, 0) / largos.length) : c.duracion
}
export type Lectura = { dia: number; fase: Fase; largo: number; proximo: string; faltan: number; atraso: number }
/** En qué anda el ciclo un día dado. Es una estimación por calendario. */
export function leer(c: Ciclo, k: string): Lectura | null {
  const ini = comienzos(c).filter((x) => x <= k).pop()
  if (!ini) return null
  const largo = duracionMedia(c)
  const dia = entre(ini, k) + 1
  if (dia > largo + 45) return null
  const ov = largo - 14
  const fase: Fase = c.dias[k]?.sangrado || dia <= c.periodo ? 'menstrual' : dia < ov - 1 ? 'folicular' : dia <= ov + 1 ? 'ovulatoria' : 'lutea'
  const proximo = sumar(ini, largo)
  return { dia, fase, largo, proximo, faltan: entre(k, proximo), atraso: Math.max(0, dia - 1 - largo) }
}
/** Para el calendario: anotado, previsto o nada. */
export function marca(c: Ciclo, k: string, hoy: string): 'anotado' | 'previsto' | null {
  if (c.dias[k]?.sangrado) return 'anotado'
  if (k <= hoy) return null
  const l = leer(c, hoy)
  if (!l) return null
  const desde = l.proximo < hoy ? hoy : l.proximo
  const n = entre(desde, k)
  return n >= 0 && n % l.largo < c.periodo && n < l.largo * 3 ? 'previsto' : null
}
