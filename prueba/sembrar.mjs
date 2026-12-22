// Una estudiante de ejemplo, con las mismas columnas que usa la web.
import { randomUUID as id } from 'node:crypto'
import { aFila, TABLA } from '../src/lib/filas.ts'
import { clave, sumar, DIAS, deClave } from '../src/lib/fechas.ts'
export const APUNTE = 'El contrato es el acto jurídico por el cual dos o más partes manifiestan su consentimiento para crear, regular, modificar, transferir o extinguir relaciones jurídicas patrimoniales. Elementos esenciales: consentimiento, objeto y causa. La lesión es un vicio que se da cuando una parte explota la necesidad, debilidad psíquica o inexperiencia de la otra y obtiene una ventaja patrimonial evidentemente desproporcionada. Se presume la explotación si hay notable desproporción. La acción prescribe a los dos años.'
export function sembrar(db, u) {
  const hoy = clave(), d = (n) => DIAS[deClave(sumar(hoy, n)).getDay()]
  const pon = (c, xs) => { for (const x of xs) (db[TABLA[c]] ??= []).push({ id: id(), created_at: new Date().toISOString(), user_id: u, ...aFila[c](x) }) }
  const h = (day, a, b) => ({ id: id(), day, startTime: a, endTime: b })
  const m = (x) => ({ type: 'Egreso', is_extra: false, tags: [], status: 'Completado', payment_method: 'Efectivo', date: hoy, ...x })
  db.profiles = [{ id: u, full_name: 'Sofía Prueba', career: 'Abogacía', institution: 'UBA', currency: 'ARS', email: 'x' }]
  pon('asignaturas', [
    { name: 'Derecho Civil II', career: 'Abogacía', professor: 'Dra. Paz', aula: '204', status: 'Cursando', absences: 2, maxAbsences: 5, schedules: [h(d(0), '18:00', '20:00'), h(d(2), '18:00', '20:00')], milestones: [{ id: id(), title: 'Segundo parcial', date: sumar(hoy, 5), time: '18:00', type: 'Parcial' }], notes: [{ id: id(), title: 'Unidad 4: el contrato', date: hoy, content: APUNTE }], materials: [] },
    { name: 'Historia Constitucional', career: 'Abogacía', status: 'Cursando', absences: 0, maxAbsences: 4, schedules: [h(d(1), '09:00', '11:00')], milestones: [{ id: id(), title: 'Monografía', date: sumar(hoy, 12), type: 'Entrega' }], notes: [], materials: [] },
    { name: 'Introducción al Derecho', career: 'Abogacía', status: 'Aprobada', grade: 9, absences: 0, maxAbsences: 0, schedules: [], milestones: [], notes: [], materials: [] }])
  pon('eventos', [{ title: 'Cena con Juli', date: hoy, time: '21:30', endTime: '23:00', color: '#8B5E75' }, { title: 'Turno médico', date: sumar(hoy, 3), time: '10:00' }])
  pon('movimientos', [m({ type: 'Ingreso', amount: 420000, description: 'Beca', tags: ['Beca'], date: sumar(hoy, -10) }), m({ amount: 180000, description: 'Alquiler', tags: ['Casa'], date: sumar(hoy, -8) }), m({ amount: 12500.5, is_extra: true, description: 'Café con apuntes', tags: ['Salidas'] }), m({ amount: 30000, description: 'Internet', tags: ['Casa'], status: 'Pendiente', due_date: sumar(hoy, 1) })])
  pon('diario', [-1, -2, -4].map((n, i) => ({ date: `${sumar(hoy, n)}T21:10:00.000Z`, mood: ['Radiante', 'Equilibrada', 'Agotada'][i], content: ['Rendí mejor de lo que esperaba. Caminé a casa por el parque.', 'Día tranquilo, avancé con Civil.', 'Dormí poco.'][i], isLocked: false, photos: [] })))
}
