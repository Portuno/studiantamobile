/** Lo que el Oráculo sabe de ella. La plata, el ciclo y el diario no van salvo que ella pregunte por eso. */
import type { Asignatura, Estado } from './tipos.ts'
import { DIAS, deClave, diaDe, horaDe, clave, sumar } from './fechas.ts'
import { agenda, proximosHitos } from './dia.ts'
import { FASES, leer } from './ciclo.ts'
import { mes, plata } from './plata.ts'

export const materialDe = (a: Asignatura) =>
  [...a.notes.map((n) => `## ${n.title}\n${n.content.replace(/<[^>]+>/g, ' ')}`), ...a.materials.filter((m) => m.content && !m.content.startsWith('data:')).map((m) => `## ${m.name}\n${m.content}`)].join('\n\n')

export function contexto(e: Estado, pregunta: string, asignaturaId?: string): string {
  const hoy = clave()
  const t: string[] = [`Hoy es ${DIAS[deClave(hoy).getDay()]} ${hoy}, son las ${horaDe()}.`]
  const p = e.perfil
  t.push(`Ella: ${p.nombre || 'sin nombre'}${p.carrera ? `, estudia ${p.carrera}` : ''}${p.institucion ? ` en ${p.institucion}` : ''}.`)
  if (e.asignaturas.length) t.push('Materias:\n' + e.asignaturas.map((a) => `- ${a.name} (${a.status}${a.grade ? `, nota ${a.grade}` : ''}; faltas ${a.absences}${a.maxAbsences ? ` de ${a.maxAbsences}` : ''}${a.schedules.length ? `; ${a.schedules.map((h) => `${h.day} ${h.startTime}-${h.endTime}`).join(', ')}` : ''})`).join('\n'))
  const h = proximosHitos(e, hoy)
  if (h.length) t.push('Exámenes y entregas:\n' + h.slice(0, 12).map((x) => `- ${x.fecha}: ${x.tipo} "${x.titulo}" de ${x.asignatura}`).join('\n'))
  const semana = Array.from({ length: 7 }, (_, i) => sumar(hoy, i)).flatMap((k) => agenda(e, k).filter((c) => c.tipo === 'evento').map((c) => `- ${k} ${c.hora ?? ''} ${c.titulo}`))
  if (semana.length) t.push('Compromisos de la semana:\n' + semana.join('\n'))
  const min = e.sesiones.filter((s) => s.fecha.slice(0, 10) >= sumar(hoy, -6)).reduce((a, s) => a + s.minutos, 0)
  if (min) t.push(`Estudió ${min} minutos con el reloj en los últimos 7 días.`)
  const q = pregunta.toLowerCase()
  if (/plata|gast|ahorr|dinero|balanza|alquiler|pagar|caro|presupuest|sueldo|cobr/.test(q)) {
    const m = mes(e.movimientos, hoy.slice(0, 7))
    t.push(`Balanza del mes: entró ${plata(m.entro, p.moneda)}, fijos ${plata(m.fijos, p.moneda)}, extras ${plata(m.extras, p.moneda)}, queda ${plata(m.queda, p.moneda)}. Por rubro: ${m.etiquetas.slice(0, 6).map(([a, b]) => `${a} ${plata(b, p.moneda)}`).join(', ') || 'nada'}.`)
  }
  if (/ciclo|período|periodo|menstru|regla|ovul|spm|cólico|colico/.test(q) && e.ciclo.activo) {
    const l = leer(e.ciclo, hoy)
    if (l) t.push(`Ciclo: día ${l.dia}, fase ${FASES[l.fase].nombre.toLowerCase()}; próximo período estimado ${l.proximo}.`)
  }
  if (/diario|ánimo|animo|me sient|sentí|triste|ansie|cansad|agotad|estres|llor/.test(q)) {
    const d = e.diario.filter((x) => !x._cerrado && !x.isLocked).slice(0, 4)
    if (d.length) t.push('Últimas entradas de su diario:\n' + d.map((x) => `- ${diaDe(x.date)} (${x.mood}): ${x.content.slice(0, 280)}`).join('\n'))
  }
  const a = e.asignaturas.find((x) => x.id === asignaturaId)
  if (a) t.push(`La charla es sobre ${a.name}${a.professor ? ` (docente: ${a.professor})` : ''}. Su material:\n${materialDe(a).slice(0, 28_000) || 'todavía no cargó apuntes.'}`)
  return t.join('\n\n')
}
