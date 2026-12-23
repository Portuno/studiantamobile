import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { clave, cuando, diaDe, entre, leerFecha, leerHora, mesEnSemanas, sumar } from '../src/lib/fechas.ts'
import { comienzos, duracionMedia, leer, marca } from '../src/lib/ciclo.ts'
import { leerMonto, mes, plata } from '../src/lib/plata.ts'
import { necesito } from '../src/lib/notas.ts'
import { agenda, aro, carta, proximosHitos, racha } from '../src/lib/dia.ts'
import { contexto } from '../src/lib/contexto.ts'
import { aFila, deFila, juntar } from '../src/lib/filas.ts'
import { abrir, cerrar, claveDeContrasena, claveDeUsuario, pareceCifrado } from '../src/lib/cifrado.ts'

const ciclo = (dias: any = {}, x: any = {}) => ({ activo: true, duracion: 28, periodo: 5, dias, ...x })
const asig = (x: any = {}) => ({ id: 'a1', name: 'Civil', career: '', status: 'Cursando', absences: 0, maxAbsences: 0, milestones: [], schedules: [], notes: [], materials: [], ...x })
const estado = (x: any = {}) => ({ perfil: { nombre: 'Ana', carrera: '', institucion: '', moneda: 'EUR' }, asignaturas: [], eventos: [], diario: [], movimientos: [], comidas: [], recuerdos: [], cofres: [], sesiones: [], examenes: [], cuidados: {}, sellos: {}, ciclo: ciclo({}, { activo: false }), ...x }) as any
const texto = (t: { t: string }[]) => t.map((x) => x.t).join('')

test('fechas: sumar cruza meses, años y cambios de hora', () => {
  assert.equal(sumar('2026-12-31', 1), '2027-01-01'); assert.equal(sumar('2028-02-28', 1), '2028-02-29')
  for (let i = -400; i < 400; i += 7) assert.equal(entre('2026-12-22', sumar('2026-12-22', i)), i)
  assert.equal(cuando('2026-12-23', '2026-12-22'), 'mañana'); assert.equal(cuando('2026-12-30', '2026-12-22'), 'en 8 días')
})
test('fechas: un día guardado sin hora no se corre', () => {
  assert.equal(diaDe('2026-12-22'), '2026-12-22'); assert.equal(diaDe('2026-12-22T00:00:00+00:00'), '2026-12-22'); assert.equal(diaDe(new Date(2026, 11, 22, 23, 50).toISOString()), '2026-12-22')
})
test('fechas y horas escritas a mano', () => {
  assert.equal(leerFecha('5/3', '2027-01-01'), '2027-03-05'); assert.equal(leerFecha('31/2', '2027-01-01'), null)
  assert.equal(leerHora('9'), '09:00'); assert.equal(leerHora('9:30'), '09:30'); assert.equal(leerHora('25:00'), null); assert.equal(leerHora(''), null)
})
test('el mes empieza en lunes y cubre todos los días', () => {
  for (let m = 0; m < 12; m++) { const s = mesEnSemanas(2027, m).flat(); assert.equal(s.length % 7, 0); assert.equal(s.filter((k) => k.startsWith(`2027-${String(m + 1).padStart(2, '0')}`)).length, new Date(2027, m + 1, 0).getDate()) }
})
test('ciclo: comienzos, promedio, fase y atraso', () => {
  const d: any = {}
  for (const i of ['2026-10-01', '2026-10-31', '2026-11-30']) for (let j = 0; j < 4; j++) d[sumar(i, j)] = { sangrado: 2 }
  const c = ciclo(d)
  assert.deepEqual(comienzos(c), ['2026-10-01', '2026-10-31', '2026-11-30']); assert.equal(duracionMedia(c), 30)
  assert.equal(leer(c, '2026-11-30')!.dia, 1); assert.equal(leer(c, '2026-12-15')!.fase, 'ovulatoria'); assert.equal(leer(c, '2026-12-20')!.proximo, '2026-12-30')
  assert.equal(leer(c, '2026-12-30')!.atraso, 0); assert.equal(leer(c, '2027-01-02')!.atraso, 3)
  assert.equal(marca(c, '2026-12-30', '2026-12-22'), 'previsto'); assert.equal(marca(c, '2026-12-28', '2026-12-22'), null); assert.equal(marca(c, '2026-12-01', '2026-12-22'), 'anotado')
  assert.equal(leer(ciclo(), '2026-12-22'), null)
})
test('ciclo: un día sin anotar en el medio no abre otro período', () => { assert.equal(comienzos(ciclo({ '2026-12-01': { sangrado: 2 }, '2026-12-03': { sangrado: 1 } })).length, 1) })
test('plata: montos escritos de varias formas', () => {
  for (const [t, n] of [['1.234,50', 1234.5], ['1,234.50', 1234.5], ['12,5', 12.5], ['1.500', 1500], ['1.234.567', 1234567], ['$ 80', 80], ['0', null], ['hola', null], ['', null]] as const) assert.equal(leerMonto(t), n, t)
})
test('plata: cómo se escribe', () => { assert.equal(plata(227499.5, 'ARS'), '$ 227.499,50'); assert.equal(plata(12, 'EUR'), '12 €'); assert.equal(plata(-1234567, 'USD'), '−US$ 1.234.567') })
test('plata: el mes separa fijos y extras y no cuenta lo pendiente', () => {
  const m = (x: any) => ({ id: 'x', type: 'Egreso', amount: 10, is_extra: false, tags: [], status: 'Completado', date: '2026-12-05', ...x })
  const r = mes([m({ type: 'Ingreso', amount: 100 }), m({}), m({ is_extra: true, amount: 0.1 }), m({ is_extra: true, amount: 0.2 }), m({ status: 'Pendiente', amount: 50 }), m({ date: '2026-11-30' })] as any, '2026-12')
  assert.deepEqual([r.entro, r.fijos, r.extras, r.queda], [100, 10, 0.3, 89.7])
})
test('notas: cuánto falta', () => {
  assert.deepEqual(necesito([{ nota: 5, peso: 50 }, { nota: null, peso: 50 }], 6, 10), { tipo: 'falta', nota: 7 })
  assert.equal(necesito([{ nota: 2, peso: 80 }, { nota: null, peso: 20 }], 6, 10).tipo, 'imposible'); assert.equal(necesito([{ nota: 9, peso: 80 }, { nota: null, peso: 20 }], 6, 10).tipo, 'ya')
  assert.equal(necesito([{ nota: 9, peso: 80 }], 6, 10).tipo, 'incompleto'); assert.deepEqual(necesito([{ nota: 8, peso: 100 }], 6, 10), { tipo: 'cerrado', final: 8 })
})
test('la carta cuenta el día', () => {
  const a = asig({ aula: '4', schedules: [{ id: 'h', day: 'Martes', startTime: '10:00', endTime: '12:00' }], milestones: [{ id: 'm', title: 'Primer parcial', date: '2026-12-25', type: 'Parcial' }] })
  const e = estado({ asignaturas: [a] })
  assert.match(texto(carta(e, '2026-12-22', '08:00')), /^Hoy cursás Civil a las 10:00 en el aula 4\. Se viene Primer parcial de Civil, el viernes\. $/)
  assert.match(texto(carta(e, '2026-12-22', '13:00')), /^Ya terminaste las clases/); assert.match(texto(carta(e, '2026-12-23', '08:00')), /^Hoy no tenés clases/)
  assert.match(texto(carta(estado(), '2026-12-22', '08:00')), /tus materias/)
  assert.equal(agenda(e, '2026-12-25')[0].tipo, 'hito'); assert.equal(proximosHitos(estado({ asignaturas: [asig({ milestones: [{ id: 'm', title: 'x', date: '2026-12-25', type: 'Parcial', listo: true }] })] }), '2026-12-22').length, 0)
})
test('aro y racha', () => {
  assert.deepEqual(aro(estado({ cuidados: { '2026-12-22': ['x'] }, diario: [{ id: 'd', date: '2026-12-22', content: '' }] }), '2026-12-22'), [false, true, true])
  assert.equal(racha({ '2026-12-21': 'a', '2026-12-20': 'b', '2026-12-18': 'c' }, '2026-12-22'), 2)
})
test('el Oráculo no recibe diario, ciclo ni plata si ella no pregunta por eso, y nunca lo que tiene candado', () => {
  const e = estado({ diario: [{ id: 'd', date: clave(), mood: 'Agotada', content: 'secreto-abierto', isLocked: false }, { id: 'f', date: clave(), mood: 'Agotada', content: 'secreto-cerrado', isLocked: true }], movimientos: [{ id: 'm', type: 'Egreso', amount: 77, is_extra: true, tags: ['Ropa'], status: 'Completado', date: clave() }], ciclo: ciclo({ [clave()]: { sangrado: 2 } }) })
  const n = contexto(e, 'explicame la mitosis'); assert.doesNotMatch(n, /secreto|Ropa|Ciclo/)
  const s = contexto(e, 'estoy cansada y triste'); assert.match(s, /secreto-abierto/); assert.doesNotMatch(s, /secreto-cerrado/)
  assert.match(contexto(e, 'en qué gasto?'), /Ropa/)
})
test('filas: ida y vuelta sin perder nada', () => {
  const a = asig({ professor: 'Paz', grade: 8, maxAbsences: 3, notes: [{ id: 'n', title: 't', content: 'c', date: 'd' }] })
  assert.deepEqual(JSON.parse(JSON.stringify(deFila.asignaturas({ id: 'a1', ...aFila.asignaturas(a) }))), JSON.parse(JSON.stringify(a)))
  assert.equal(aFila.metas({ checklist: [{ done: true }, { done: false }], status: 'en_proceso' }).progress_percentage, 50)
})
test('juntar: lo que no subió manda, lo borrado no vuelve y lo que se fue de la nube se va', () => {
  const r = juntar<any>([{ id: '1', v: 'mio', _sucio: true, _nube: true }, { id: '2', v: 'viejo', _nube: true }, { id: '3', v: 'nuevo', _sucio: true }, { id: '4', v: 'ido', _nube: true }], [{ id: '1', v: 'nube' }, { id: '2', v: 'fresco' }, { id: '5', v: 'borrado' }], ['5'], true)
  assert.deepEqual(r.map((x) => [x.id, x.v]), [['3', 'nuevo'], ['1', 'mio'], ['2', 'fresco']])
  assert.ok(juntar<any>([{ id: '4', _nube: true }], [], [], false).length === 1)
})
test('cifrado: idéntico al de la web, en los dos sentidos y también sin Web Crypto', async () => {
  const s = webcrypto.subtle, utf = (t: string) => new TextEncoder().encode(t), sal = Buffer.from(webcrypto.getRandomValues(new Uint8Array(32)))
  const web = async (clv: string, sl: Uint8Array) => s.deriveKey({ name: 'PBKDF2', salt: sl as any, iterations: 100000, hash: 'SHA-256' }, await s.importKey('raw', utf(clv), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const kWeb = await web('mi clave ñ', sal), k = await claveDeContrasena('mi clave ñ', sal.toString('base64'))
  assert.deepEqual(Buffer.from(await s.exportKey('raw', kWeb)), Buffer.from(k))
  assert.deepEqual(Buffer.from(await s.exportKey('raw', await web('usuario-1', utf('studianta-encryption-password-storage-salt-v1')))), Buffer.from(await claveDeUsuario('usuario-1')))
  const iv = webcrypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await s.encrypt({ name: 'AES-GCM', iv }, kWeb, utf('Querida yo: año nuevo 🌹')))
  assert.equal(abrir(Buffer.concat([iv, c]).toString('base64'), k), 'Querida yo: año nuevo 🌹')
  const mio = Buffer.from(cerrar('hola ñandú', k, iv), 'base64')
  assert.equal(new TextDecoder().decode(await s.decrypt({ name: 'AES-GCM', iv: mio.subarray(0, 12) }, kWeb, mio.subarray(12))), 'hola ñandú')
  assert.ok(pareceCifrado(cerrar('hola', k, iv))); assert.ok(!pareceCifrado('https://x.supabase.co/a/b/c.jpg')); assert.ok(!pareceCifrado('Hoy fue un día muy largo y raro'))
  const { pbkdf2Async } = await import('@noble/hashes/pbkdf2.js'), { sha256 } = await import('@noble/hashes/sha2.js')
  assert.deepEqual(Buffer.from(await pbkdf2Async(sha256, utf('mi clave ñ'), new Uint8Array(sal), { c: 100000, dkLen: 32 })), Buffer.from(k))
})
