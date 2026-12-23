// Una ficha real de cada enlace, con la app de prueba andando (npm run probar). Uso: node prueba/fichas.mjs ["enlace|lo que interesa"…]
const T = 'Bearer ' + (await (await fetch('http://127.0.0.1:8098/auth/v1/token?grant_type=password', { method: 'POST', body: '{"password":"x"}' })).json()).access_token
const api = async (r, j) => { const x = await fetch(`http://localhost:8099/api/${r}`, { method: 'POST', headers: { authorization: T, 'content-type': 'application/json' }, body: JSON.stringify(j), signal: AbortSignal.timeout(80_000) }); return x.json() }
const de = process.argv.slice(2)
const casos = de.length ? de : ['https://www.recetasnestle.com.ar/recetas/chipa|', 'https://youtu.be/knD-W1ujATk|Qué app recomienda', 'https://es.wikipedia.org/wiki/Contrato|Para estudiar', 'https://www.instagram.com/p/CUbHfhpswxt/|Qué lugares nombra', 'https://www.tiktok.com/@scout2015/video/6718335390845095173|']
const hoy = new Date().toISOString().slice(0, 10)
await Promise.all(casos.map(async (c) => {
  const [url, pedido] = c.split('|'), t = Date.now()
  try {
    const e = await api('enlace', { url }), t1 = Date.now()
    const f = await api('ia', { tarea: 'ficha', datos: { ...e, imagen: e.texto.length < 700 ? e.foto : undefined, foto: undefined, pedido, hoy } })
    console.log(`\n■ ${url} «${pedido}» leer ${t1 - t} ms, ficha ${Date.now() - t1} ms\n${JSON.stringify(f, null, 1).slice(0, 2200)}`)
  } catch (x) { console.log(`\n■ ${url} FALLA`, x.message) }
}))
