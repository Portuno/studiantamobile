import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aTexto, buscarUrl, claseDe, deSubtitulos, leerAdentro, ordenados, sitioDe, traerEnlace } from '../src/lib/enlaces.ts'
import { aFila, deFila } from '../src/lib/filas.ts'

test('reconoce de dónde viene lo compartido', () => {
  const de = (u: string) => `${sitioDe(u)}/${claseDe(u)}`
  assert.equal(de('https://www.instagram.com/reel/abc/?igsh=x'), 'Instagram/video')
  assert.equal(de('https://www.instagram.com/p/abc/'), 'Instagram/enlace')
  assert.equal(de('https://vm.tiktok.com/ZM1/'), 'TikTok/video')
  assert.equal(de('https://twitter.com/jack/status/20'), 'X/enlace')
  assert.equal(de('https://x.com/jack/status/20'), 'X/enlace')
  assert.equal(de('https://www.netflix.com/title/1'), 'netflix.com/enlace')
  assert.equal(de('https://maps.app.goo.gl/x'), 'Google Maps/lugar')
  assert.equal(buscarUrl('Mirá este reel https://www.instagram.com/reel/abc/?igsh=x, te va a gustar'), 'https://www.instagram.com/reel/abc/?igsh=x')
})
test('de una receta saca los ingredientes y deja afuera el menú', () => {
  const h = `<head><meta name="description" content="Chip&aacute; casero"><script type="application/ld+json">{"@graph":[{"@type":"WebSite","name":"No"},{"@type":"Recipe","name":"Chipá","recipeIngredient":["500 g de almidón","2 huevos"],"aggregateRating":{"x":1}}]}</script></head><body><nav>Inicio Contacto</nav><article><h1>Chipá</h1><p>${'Mezclá todo con las manos. '.repeat(20)}</p><ul><li>Horno fuerte</li></ul><script>var x=1</script></article><footer>Copyright</footer></body>`
  const x = leerAdentro(h, 'https://cocina.com/chipa')
  assert.match(x.texto, /500 g de almidón/); assert.match(x.texto, /- Horno fuerte/)
  assert.doesNotMatch(x.texto, /Contacto|Copyright|var x|aggregateRating|WebSite/)
  assert.equal(x.fuente, 'pagina')
  assert.equal(ordenados('<script type="application/ld+json">{roto</script>'), '')
})
test('de Instagram queda lo que escribió, sin los likes', () => {
  const x = leerAdentro('<meta property="og:description" content="6,766 likes, 29 comments - cocina.facil el September 29, 2021: &quot;Budín &quot;de limón&quot;&#10;2 huevos&quot;. ">', 'https://www.instagram.com/reel/abc/')
  assert.equal(x.autor, 'cocina.facil'); assert.equal(x.texto, 'Budín "de limón" 2 huevos'); assert.equal(x.fuente, 'pie')
})
test('X se lee por su servicio para citar, y si algo falla el enlace queda igual', async () => {
  const x = await traerEnlace('https://x.com/a/status/1', (async (u: string) => { assert.match(u, /^https:\/\/publish\.x\.com\/oembed/); return Response.json({ author_name: 'Ana', html: '<blockquote><p lang="es">Hola<br>mundo</p>&mdash; Ana</blockquote>' }) }) as any)
  assert.equal(x.texto, 'Hola\nmundo'); assert.equal(x.titulo, 'Ana: Hola mundo')
  const y = await traerEnlace('https://x.com/a/status/1', (async () => new Response('', { status: 500 })) as any)
  assert.deepEqual([y.titulo, y.sitio, y.texto], ['', 'X', ''])
})
test('subtítulos a texto, sin tiempos ni repetidos', () => assert.equal(deSubtitulos('WEBVTT\n\n1\n00:00.000 --> 00:01.000\nHola <c>a todas</c>\n\n2\n00:01.000 --> 00:02.000\nHola a todas\nEmpezamos'), 'Hola a todas Empezamos'))
test('aTexto separa párrafos', () => assert.equal(aTexto('<p>Uno &amp; dos</p><p>Tres</p>'), 'Uno & dos\nTres'))
test('la ficha va y vuelve de la base, y si viene rota no molesta', () => {
  const ficha = { tipo: 'receta', titulo: 'Chipá', resumen: 'Rico.', secciones: [], datos: [], lugares: [], fuente: 'pie', hecha: 'x' }
  const f = aFila.recuerdos({ id: 'a', dia: '2026-12-23', creado: 'x', clase: 'enlace', ficha, pedido: 'los pasos', porHacer: 2 })
  assert.equal(typeof f.card, 'string'); assert.equal('porHacer' in f, false)
  const r = deFila.recuerdos({ id: 'a', ...f }); assert.deepEqual(r.ficha, ficha); assert.equal(r.pedido, 'los pasos')
  assert.equal(deFila.recuerdos({ id: 'a', date: '2026-12-23', card: '{mal' }).ficha, undefined)
})
