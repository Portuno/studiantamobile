// Cada tarea de la IA contra NaN, a través del servidor local. Uso: node prueba/ia.mjs foto.jpg [tarea…]
import { readFileSync } from 'node:fs'
import { APUNTE as mat } from './sembrar.mjs'
const T = 'Bearer ' + (await (await fetch('http://127.0.0.1:8098/auth/v1/token?grant_type=password', { method: 'POST', body: '{"password":"x"}' })).json()).access_token
const [foto0, ...solo] = process.argv.slice(2)
const foto = `data:image/${foto0.endsWith('png') ? 'png' : 'jpeg'};base64,` + readFileSync(foto0).toString('base64')
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
const ctx = `Hoy es Martes ${dia(0)}, son las 15:40.\nElla: Sofía, estudia Abogacía.\nMaterias:\n- Derecho Civil II (Cursando; Martes 18:00-20:00)\nExámenes: ${dia(5)}: Parcial "Segundo parcial" de Derecho Civil II`
const asignatura = 'Derecho Civil II'
const casos = {
  oraculo: { mensajes: [{ rol: 'user', texto: '¿Qué tengo que priorizar esta semana?' }], contexto: ctx }, oraculoFoto: { mensajes: [{ rol: 'user', texto: '¿Qué ves en la imagen?' }], contexto: ctx, imagen: foto },
  resumen: { asignatura, material: mat }, tarjetas: { asignatura, material: mat, cantidad: 6 }, examen: { asignatura, material: mat, cantidad: 4, dificultad: 'media' },
  plan: { hoy: dia(0), examen: 'Parcial: Segundo parcial', fecha: dia(5), asignatura, contexto: ctx + '\nTemas que tiene cargados: ninguno todavía' }, 'leer-foto': { imagen: foto },
  balanza: { contexto: 'Moneda ARS. Entró 420000, fijos 180000, extras 12500, queda 227500.' }, comida: { texto: 'tostadas con palta y un café con leche' }, pasos: { meta: 'Irme de intercambio a España' },
}
await Promise.all(Object.entries(casos).filter(([k]) => !solo.length || solo.includes(k)).map(async ([k, datos]) => {
  const t0 = Date.now(); let primero = 0
  try {
    const r = await fetch('http://localhost:8099/api/ia', { method: 'POST', headers: { authorization: T, 'content-type': 'application/json' }, body: JSON.stringify({ tarea: k.replace('Foto', ''), datos }), signal: AbortSignal.timeout(60000) })
    let t = ''; const de = new TextDecoder(); for await (const x of r.body) { primero ||= Date.now() - t0; t += de.decode(x, { stream: true }) }
    console.log(`\n■ ${k} ${r.status} ${Date.now() - t0} ms (primero ${primero}) ${t.length} car.\n${t.slice(0, 700)}`)
  } catch (e) { console.log(`\n■ ${k} FALLA ${Date.now() - t0} ms`, e.message) }
}))
