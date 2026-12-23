/** Qué pasa un día, y cómo se cuenta. Todo se arma en el teléfono, sin IA. */
import type { Estado } from './tipos.ts'
import { corta, cuando, DIAS, deClave, diaDe, entre, sumar } from './fechas.ts'
import { FASES, leer } from './ciclo.ts'

export type Cosa = { id: string; tipo: 'clase' | 'hito' | 'evento' | 'pago'; hora?: string; hasta?: string; titulo: string; detalle?: string; color?: string; asignaturaId?: string; eventoId?: string; listo?: boolean }
const enAula = (a?: string) => (a ? (/^aula\b/i.test(a) ? a : `Aula ${a}`) : undefined)
export function agenda(e: Pick<Estado, 'asignaturas' | 'eventos' | 'movimientos'>, k: string): Cosa[] {
  const dia = DIAS[deClave(k).getDay()]
  const out: Cosa[] = []
  for (const a of e.asignaturas) {
    if (a.status === 'Cursando' && (!a.termStart || a.termStart.slice(0, 10) <= k) && (!a.termEnd || a.termEnd.slice(0, 10) >= k))
      for (const h of a.schedules) if (h.day === dia) out.push({ id: `c${a.id}${h.id}`, tipo: 'clase', hora: corta(h.startTime), hasta: corta(h.endTime), titulo: a.name, detalle: enAula(a.aula || a.room), asignaturaId: a.id })
    for (const m of a.milestones) if (m.date?.slice(0, 10) === k) out.push({ id: `h${m.id}`, tipo: 'hito', hora: corta(m.time) || undefined, titulo: m.title, detalle: `${m.type} · ${a.name}`, asignaturaId: a.id, listo: m.listo })
  }
  for (const v of e.eventos) if (v.date === k) out.push({ id: `e${v.id}`, tipo: 'evento', hora: corta(v.time) || undefined, hasta: corta(v.endTime) || undefined, titulo: v.title, detalle: v._cerrado ? undefined : v.description, color: v.color, eventoId: v.id })
  for (const m of e.movimientos) if (m.status === 'Pendiente' && (m.due_date ?? m.date).slice(0, 10) === k) out.push({ id: `p${m.id}`, tipo: 'pago', titulo: (!m._cerrado && m.description) || 'Pago pendiente', detalle: m.type === 'Egreso' ? 'Vence' : 'Te tienen que pagar' })
  return out.sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'))
}
export type Proximo = { titulo: string; tipo: string; fecha: string; hora?: string; asignaturaId: string; asignatura: string; hitoId: string }
export function proximosHitos(e: Pick<Estado, 'asignaturas'>, hoy: string, dias = 60): Proximo[] {
  return e.asignaturas.filter((a) => a.status !== 'Aprobada').flatMap((a) => a.milestones.filter((m) => m.date && !m.listo && m.date.slice(0, 10) >= hoy && entre(hoy, m.date) <= dias)
    .map((m) => ({ titulo: m.title, tipo: m.type, fecha: m.date.slice(0, 10), hora: corta(m.time) || undefined, asignaturaId: a.id, asignatura: a.name, hitoId: m.id })))
    .sort((a, b) => (a.fecha + (a.hora ?? '')).localeCompare(b.fecha + (b.hora ?? '')))
}
/** Mente, cuerpo y alma: qué tuvo hoy. */
export function aro(e: Estado, k: string): [boolean, boolean, boolean] {
  return [
    e.sesiones.some((s) => s.fecha.slice(0, 10) === k && s.minutos >= 5) || e.asignaturas.some((a) => a.notes.some((n) => n.date && diaDe(n.date) === k)) || e.examenes.some((x) => x.terminado && x.fecha === k),
    !!e.cuidados[k]?.length || e.comidas.some((c) => c.date === k) || !!e.ciclo.dias[k],
    e.diario.some((d) => diaDe(d.date) === k) || e.recuerdos.some((r) => r.dia === k),
  ]
}
export type Trozo = { t: string; ir?: string }
const y = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`)
/** La carta del día: lo que hay, contado en dos o tres frases. Los trozos con `ir` se pueden tocar. */
export function carta(e: Estado, hoy: string, hora: string): Trozo[] {
  if (!e.asignaturas.length) return [{ t: 'Esta carta se escribe sola con lo que vayas cargando. Empecemos por ' }, { t: 'tus materias', ir: '/asignaturas' }, { t: ': con los horarios y los parciales, cada mañana te cuento qué te espera.' }]
  const out: Trozo[] = []
  const cosas = agenda(e, hoy).filter((c) => !c.listo)
  const faltan = cosas.filter((c) => !c.hora || c.hora >= hora)
  const clases = faltan.filter((c) => c.tipo === 'clase').slice(0, 3)
  const otras = faltan.filter((c) => c.tipo !== 'clase')
  if (clases.length) {
    out.push({ t: 'Hoy cursás ' })
    clases.forEach((c, i) => {
      const fin = i === clases.length - 1 ? '. ' : i === clases.length - 2 ? ' y ' : ', '
      out.push({ t: c.titulo, ir: `/asignatura/${c.asignaturaId}` }, { t: ` a las ${c.hora}${c.detalle ? ` en el ${c.detalle[0].toLowerCase()}${c.detalle.slice(1)}` : ''}${fin}` })
    })
  } else out.push({ t: cosas.some((c) => c.tipo === 'clase') ? 'Ya terminaste las clases de hoy. ' : 'Hoy no tenés clases. ' })
  if (otras.length) out.push({ t: 'También está ' }, { t: y(otras.slice(0, 3).map((c) => `${c.titulo}${c.hora ? ` (${c.hora})` : ''}`)), ir: '/calendario' }, { t: '. ' })
  const h = proximosHitos(e, sumar(hoy, 1))[0]
  if (h) out.push({ t: `${entre(hoy, h.fecha) <= 7 ? 'Se viene' : 'Lo próximo es'} ` }, { t: h.titulo, ir: `/asignatura/${h.asignaturaId}` }, { t: ` de ${h.asignatura}, ${cuando(h.fecha, hoy)}. ` })
  const l = e.ciclo.activo ? leer(e.ciclo, hoy) : null
  if (l) out.push({ t: l.atraso > 0 ? `Tu período viene ${l.atraso} ${l.atraso === 1 ? 'día' : 'días'} después de lo esperado` : `Estás en el día ${l.dia} de tu ciclo`, ir: '/ciclo' }, { t: l.atraso > 0 ? '.' : `. ${FASES[l.fase].animo}` })
  return out
}
/** Días seguidos sellados, contando desde hoy o desde ayer. */
export function racha(sellos: Record<string, string>, hoy: string): number {
  let k = sellos[hoy] ? hoy : sumar(hoy, -1), n = 0
  while (sellos[k]) { n++; k = sumar(k, -1) }
  return n
}
