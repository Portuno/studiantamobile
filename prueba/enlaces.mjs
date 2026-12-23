// Qué se logra leer de cada sitio, con enlaces reales. Uso: node prueba/enlaces.mjs [enlace…]
import { claseDe, traerEnlace } from '../src/lib/enlaces.ts'
const de = process.argv.slice(2)
const xs = de.length ? de : ['https://www.instagram.com/p/CUbHfhpswxt/', 'https://www.tiktok.com/@scout2015/video/6718335390845095173', 'https://x.com/jack/status/20', 'https://youtu.be/knD-W1ujATk', 'https://www.pinterest.com/pin/99360735500167749/',
  'https://www.recetasnestle.com.ar/recetas/chipa', 'https://www.recetasgratis.net/receta-de-tortilla-de-patatas-10434.html', 'https://es.wikipedia.org/wiki/Contrato', 'https://www.reddit.com/r/IAmA/comments/z1c9z/i_am_barack_obama_president_of_the_united_states/', 'https://www.bbc.com/mundo', 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC']
await Promise.all(xs.map(async (u) => { const t = Date.now(), e = await traerEnlace(u); console.log(`\n■ ${e.sitio} · ${claseDe(u)} · ${e.fuente} · ${Date.now() - t} ms · ${e.texto.length} car.${e.imagen ? ' · con imagen' : ''}\n  ${e.titulo}\n  ${e.autor ?? '-'} | ${e.texto.slice(0, 380).replace(/\n/g, ' ⏎ ')}`) }))
