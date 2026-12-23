import test from 'node:test'
import assert from 'node:assert/strict'
import { alto, columnas, contestada, deEntrada, deRecuerdo, momento, piezas, porDia, preguntaDe, PREGUNTAS, SIN_FRASE, tapa, vuelve } from '../src/lib/album.ts'
import { buscarUrl, claseDe, leerHtml, sitioDe, traerEnlace } from '../src/lib/enlaces.ts'
import { darFormato } from '../src/lib/formato.ts'
import { aFila, deFila } from '../src/lib/filas.ts'
import { clave, diaDe, sumar } from '../src/lib/fechas.ts'
import { contexto } from '../src/lib/contexto.ts'

const rec = (x: any = {}) => ({ id: 'r1', dia: '2026-12-22', creado: '2026-12-22T10:00:00.000Z', clase: 'foto', foto: 'm:r1.jpg', forma: 1, ...x }) as any
const ent = (x: any = {}) => ({ id: 'd1', date: '2026-12-22T12:00:00.000Z', mood: 'Radiante', content: 'hola', isLocked: false, photos: [], ...x }) as any

test('álbum: junta recuerdos y diario, lo último primero, y no muestra el sello sin frase', () => {
  const ps = piezas({ recuerdos: [rec(), rec({ id: 'r2', dia: '2026-12-23' })], diario: [ent(), ent({ id: 'd2', content: SIN_FRASE })] })
  assert.deepEqual(ps.map((p) => p.id), ['r2', 'd1', 'r1'])
  assert.deepEqual([...porDia(ps).keys()], ['2026-12-23', '2026-12-22'])
})
test('álbum: lo que tiene candado no asoma en la tapa', () => {
  assert.equal(tapa([deEntrada(ent({ isLocked: true, photos: ['x.jpg'] }))]), null)
  assert.deepEqual(tapa([deRecuerdo(rec({ clase: 'enlace', foto: 'm:e.jpg' })), deEntrada(ent({ photos: ['x.jpg'] }))]), { foto: 'x.jpg' })
})
test('álbum: las columnas quedan parejas y no se pierde nada', () => {
  const ps = Array.from({ length: 25 }, (_, i) => deRecuerdo(rec({ id: `r${i}`, forma: [0.6, 1, 1.5, 3, 0][i % 5] })))
  const [a, b] = columnas(ps), h = (xs: any[]) => xs.reduce((n, p) => n + alto(p), 0)
  assert.equal(a.length + b.length, 25); assert.ok(Math.abs(h(a) - h(b)) < 1.8); assert.equal(a[0].id, 'r0'); assert.equal(b[0].id, 'r1')
})
test('álbum: lo que vuelve, primero el año', () => {
  const m = (...ks: string[]) => new Map(ks.map((k) => [k, []] as [string, any[]]))
  assert.deepEqual(vuelve(m('2025-12-22', '2026-12-15'), '2026-12-22'), { texto: 'Hace un año', dia: '2025-12-22' })
  assert.equal(vuelve(m('2026-12-15'), '2026-12-22')!.texto, 'Hace una semana'); assert.equal(vuelve(m('2027-02-28'), '2027-03-31')!.texto, 'Hace un mes'); assert.equal(vuelve(m('2026-12-22'), '2026-12-22'), null)
})
test('pregunta del día: cambia cada día, pasa por todas y se da por contestada', () => {
  assert.equal(new Set(Array.from({ length: PREGUNTAS.length }, (_, i) => preguntaDe(sumar('2026-12-22', i)))).size, PREGUNTAS.length)
  assert.ok(preguntaDe('2025-01-05')); const k = clave()
  assert.ok(contestada({ diario: [ent({ date: new Date().toISOString(), content: `**${preguntaDe(k)}**\n\nsí` })] }, k)); assert.ok(!contestada({ diario: [] }, k))
})
test('guardar en un día que pasó cae en ese día', () => { for (const k of ['2026-03-29', '2026-10-25', '2026-12-31']) assert.equal(diaDe(momento(k, new Date(2026, 11, 22, 23, 59))), k) })
test('enlaces: se encuentran entre texto y se reconoce qué son', () => {
  assert.equal(buscarUrl('Mirá https://open.spotify.com/track/abc?si=1).'), 'https://open.spotify.com/track/abc?si=1'); assert.equal(buscarUrl('studianta.com/x'), 'https://studianta.com/x')
  for (const t of ['hola', 'javascript:alert(1)', 'http://nada', '']) assert.equal(buscarUrl(t), null, t)
  assert.equal(claseDe('https://maps.app.goo.gl/x'), 'lugar'); assert.equal(claseDe('https://www.google.com.ar/maps/place/X'), 'lugar'); assert.equal(claseDe('https://www.google.com/search'), 'enlace')
  assert.equal(claseDe('https://youtu.be/x'), 'video'); assert.equal(claseDe('https://music.youtube.com/watch?v=1'), 'cancion'); assert.equal(sitioDe('https://www.pagina12.com.ar/x'), 'pagina12.com.ar'); assert.equal(claseDe(undefined), 'enlace')
})
test('enlaces: título e imagen de la página', () => {
  const h = `<meta content="Never &amp; ever &#x2022; 1" property="og:title"><meta property="og:description" content="Rick Astley · Album"><meta property='og:image' content='/a.jpg'>`
  assert.deepEqual(leerHtml(h, 'https://open.spotify.com/track/1'), { titulo: 'Never & ever • 1 · Rick Astley', sitio: 'Spotify', imagen: 'https://open.spotify.com/a.jpg' })
  const g = '<meta content="Google Maps" property="og:title"><meta property="og:image" content="https://maps.google.com/x?center=0.0%2C0.0">'
  assert.deepEqual(leerHtml(g, 'https://www.google.com/maps/place/Caf%C3%A9+Tortoni/@-34,-58'), { titulo: 'Café Tortoni', sitio: 'Google Maps', imagen: undefined })
  assert.equal(leerHtml('<title> Hola\n mundo </title><meta property="og:image" content="http://x.com/a.jpg">', 'https://x.com').imagen, undefined)
})
test('enlaces: sin señal queda guardado igual', async () => { assert.deepEqual(await traerEnlace('https://youtu.be/x', (async () => { throw new Error('sin red') }) as any), { url: 'https://youtu.be/x', titulo: '', sitio: 'YouTube', texto: '', fuente: 'pie' }) })
test('formato: pone y saca negrita, cursiva y lista', () => {
  assert.deepEqual(darFormato('hola mundo', 0, 4, 'negrita'), { t: '**hola** mundo', a: 2, b: 6 }); assert.deepEqual(darFormato('**hola** mundo', 2, 6, 'negrita'), { t: 'hola mundo', a: 0, b: 4 })
  assert.equal(darFormato('**hola**', 2, 6, 'cursiva').t, '***hola***'); assert.equal(darFormato('hola mundo', 0, 5, 'negrita').t, '**hola** mundo'); assert.deepEqual(darFormato('', 0, 0, 'negrita'), { t: '****', a: 2, b: 2 })
  assert.equal(darFormato('a\nb', 0, 3, 'negrita').t, '**a**\n**b**'); assert.equal(darFormato('x\na\nb', 2, 5, 'lista').t, 'x\n- a\n- b'); assert.equal(darFormato('- a\n- b', 0, 7, 'lista').t, 'a\nb')
})
test('filas del álbum: ida y vuelta; los archivos del teléfono no viajan', () => {
  const r = rec({ nota: 'n', rutaFoto: 'u/r1.jpg', url: 'https://x.com', titulo: 't', sitio: 's', segs: 4 }), f = aFila.recuerdos(r)
  assert.ok(!JSON.stringify(f).includes('m:')); const { foto, ...sin } = r
  assert.deepEqual(JSON.parse(JSON.stringify(deFila.recuerdos({ id: 'r1', ...f }))), sin)
  const c = { id: 'c', nombre: 'Looks', color: 2, creado: 'x', piezas: ['r1'] }; assert.deepEqual(deFila.cofres({ id: 'c', ...aFila.cofres(c) }), c)
})
test('el Oráculo no recibe el álbum', () => {
  const e: any = { perfil: { moneda: 'EUR' }, asignaturas: [], eventos: [], diario: [], movimientos: [], sesiones: [], ciclo: { activo: false, dias: {} }, recuerdos: [rec({ nota: 'secreto', titulo: 'secreto' })], cofres: [{ nombre: 'secreto' }] }
  assert.doesNotMatch(contexto(e, 'estoy triste, qué foto guardé en mi álbum?'), /secreto/)
})
