/** Cómo se escribe cada cosa en la base de studianta.com. Funciones puras: se prueban sin red (test/). */
import type { Asignatura, Cofre, Coleccion, Comida, Entrada, Evento, FichaIA, Meta, Movimiento, Recuerdo } from './tipos.ts'
import { diaDe } from './fechas.ts'

export const TABLA: Record<Coleccion, string> = {
  asignaturas: 'subjects', eventos: 'calendar_events', diario: 'journal_entries',
  movimientos: 'balanza_pro_transactions', comidas: 'nutrition_entries', metas: 'board_blocks', recuerdos: 'memories', cofres: 'memory_boxes',
}
/** Las columnas que la web guarda cifradas (si la usuaria tiene contraseña de cifrado). */
export const CIFRADAS: Partial<Record<Coleccion, string[]>> = {
  diario: ['content', 'photo', 'photos'], eventos: ['description'], movimientos: ['description', 'tags'],
  recuerdos: ['note', 'url', 'title', 'card', 'ask'], cofres: ['name'],
}
const n = (v: any) => (v === undefined || v === '' ? null : v)
const num = (v: any) => (v === null || v === undefined || v === '' ? undefined : Number(v))
const leerFicha = (v: any): FichaIA | undefined => { try { const f = typeof v === 'string' ? JSON.parse(v) : v; return f?.titulo ? { ...f, secciones: f.secciones ?? [], datos: f.datos ?? [], lugares: f.lugares ?? [] } : undefined } catch { return undefined } }
const o = <T,>(v: T | null | undefined) => (v === null ? undefined : v) as T | undefined

export const aFila: { [C in Coleccion]: (r: any) => Record<string, any> } = {
  asignaturas: (s: Asignatura) => ({
    name: s.name, career: s.career, professor: n(s.professor), email: n(s.email), phone: n(s.phone), room: n(s.room), aula: n(s.aula),
    status: s.status, absences: s.absences, max_absences: s.maxAbsences, grade: n(s.grade), term_start: n(s.termStart), term_end: n(s.termEnd),
    milestones: s.milestones, schedules: s.schedules, notes: s.notes, materials: s.materials,
  }),
  eventos: (e: Evento) => ({ title: e.title, description: n(e.description), date: e.date, time: n(e.time), end_time: n(e.endTime), color: e.color, priority: e.priority }),
  diario: (e: Entrada) => ({ date: e.date, mood: e.mood, content: e.content, is_locked: e.isLocked, photos: e.photos?.length ? e.photos : null }),
  movimientos: (m: Movimiento) => ({
    type: m.type, amount: m.amount, payment_method: m.payment_method, is_extra: m.is_extra, is_recurring: m.is_recurring, tags: m.tags,
    status: m.status, recurring_config: n(m.recurring_config), due_date: n(m.due_date), description: n(m.description), date: m.date,
  }),
  comidas: (c: Comida) => ({
    date: c.date, time: c.time, input_type: c.input_type, input_text: n(c.input_text), foods: c.foods, total_calories: c.total_calories,
    total_protein: c.total_protein, total_carbs: c.total_carbs, total_fats: c.total_fats, estimated_glucose_impact: c.estimated_glucose_impact,
    energy_score: c.energy_score, brain_food_tags: c.brain_food_tags,
  }),
  metas: (m: Meta) => ({
    name: m.name, description: m.description, image_url: n(m.imageUrl), checklist: m.checklist, status: m.status, sort_order: m.orden,
    progress_percentage: m.status === 'conseguido' ? 100 : m.checklist.length ? Math.round((m.checklist.filter((p) => p.done).length / m.checklist.length) * 100) : 0,
  }),
  recuerdos: (r: Recuerdo) => ({
    date: r.dia, created_at: r.creado, kind: r.clase, note: n(r.nota), url: n(r.url), title: n(r.titulo), site: n(r.sitio),
    ratio: n(r.forma), seconds: n(r.segs), photo_path: n(r.rutaFoto), video_path: n(r.rutaVideo),
    card: r.ficha ? JSON.stringify(r.ficha) : null, ask: n(r.pedido),
  }),
  cofres: (c: Cofre) => ({ name: c.nombre, color: c.color, created_at: c.creado, items: c.piezas }),
}
export const deFila: { [C in Coleccion]: (f: any) => any } = {
  asignaturas: (r): Asignatura => ({
    id: r.id, name: r.name ?? '', career: r.career ?? '', professor: o(r.professor), email: o(r.email), phone: o(r.phone), room: o(r.room), aula: o(r.aula),
    status: r.status ?? 'Cursando', absences: r.absences ?? 0, maxAbsences: r.max_absences ?? 0, grade: num(r.grade),
    termStart: o(r.term_start), termEnd: o(r.term_end), milestones: r.milestones ?? [], schedules: r.schedules ?? [], notes: r.notes ?? [], materials: r.materials ?? [],
  }),
  eventos: (r): Evento => ({ id: r.id, title: r.title ?? '', description: o(r.description), date: diaDe(r.date), time: o(r.time), endTime: o(r.end_time), color: r.color || '#E35B8F', priority: r.priority ?? 'low' }),
  diario: (r): Entrada => ({ id: r.id, date: r.date, mood: r.mood ?? 'Equilibrada', content: r.content ?? '', isLocked: !!r.is_locked, photos: (r.photos?.length ? r.photos : r.photo ? [r.photo] : []).filter(Boolean) }),
  movimientos: (r): Movimiento => ({
    id: r.id, type: r.type, amount: Number(r.amount) || 0, payment_method: r.payment_method ?? '', is_extra: !!r.is_extra, is_recurring: !!r.is_recurring,
    tags: r.tags ?? [], status: r.status ?? 'Completado', recurring_config: o(r.recurring_config), due_date: o(r.due_date), description: o(r.description), date: diaDe(r.date),
  }),
  comidas: (r): Comida => ({
    id: r.id, date: diaDe(r.date), time: r.time ?? '12:00', input_type: r.input_type ?? 'text', input_text: o(r.input_text), foods: r.foods ?? [],
    total_calories: Number(r.total_calories) || 0, total_protein: Number(r.total_protein) || 0, total_carbs: Number(r.total_carbs) || 0, total_fats: Number(r.total_fats) || 0,
    estimated_glucose_impact: r.estimated_glucose_impact ?? 'medium', energy_score: Number(r.energy_score) || 5, brain_food_tags: r.brain_food_tags ?? [],
  }),
  metas: (r): Meta => ({ id: r.id, name: r.name ?? '', description: r.description ?? '', imageUrl: o(r.image_url), checklist: r.checklist ?? [], status: r.status ?? 'en_proceso', orden: r.sort_order ?? 0 }),
  recuerdos: (r): Recuerdo => ({
    id: r.id, dia: diaDe(r.date), creado: r.created_at, clase: r.kind ?? 'foto', nota: o(r.note), url: o(r.url), titulo: o(r.title), sitio: o(r.site),
    forma: num(r.ratio), segs: num(r.seconds), rutaFoto: o(r.photo_path), rutaVideo: o(r.video_path), ficha: leerFicha(r.card), pedido: o(r.ask),
  }),
  cofres: (r): Cofre => ({ id: r.id, nombre: r.name ?? '', color: r.color ?? 0, creado: r.created_at, piezas: r.items ?? [] }),
}
/**
 * Junta lo de la nube con lo del teléfono: lo que cambió acá y no subió, manda; lo que ya no está en la nube, se va;
 * lo borrado acá no vuelve. `completa`: la nube devolvió todo (si no, no se da nada por borrado).
 */
export function juntar<T extends { id: string; _sucio?: boolean; _nube?: boolean; _v?: number }>(mios: T[], nube: T[], borrados: string[], completa: boolean): T[] {
  const porId = new Map(mios.map((r) => [r.id, r]))
  const fuera = new Set(borrados)
  const vistos = new Set<string>()
  const out: T[] = []
  for (const r of nube) {
    vistos.add(r.id)
    if (fuera.has(r.id)) continue
    const mio = porId.get(r.id)
    out.push(mio?._sucio ? { ...mio, _nube: true } : { ...r, _nube: true, _v: mio?._v ?? 0 })
  }
  const solos = mios.filter((r) => !vistos.has(r.id) && (r._sucio || !r._nube || !completa))
  return [...solos, ...out]
}
