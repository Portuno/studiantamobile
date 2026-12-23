// La app exportada (npm run probar:exportar) contra un doble local de Supabase: auth y tablas en memoria.
// Así se prueba todo, IA incluida, sin crear cuentas ni datos en la base real. Uso: npm run probar → http://localhost:8099
import http from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { sembrar } from './sembrar.mjs'
const APP = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = process.env.NAN_ENV || join(homedir(), 'dev/depromastro/.env')
const nan = process.env.NAN_API_KEY || (existsSync(env) ? readFileSync(env, 'utf8').match(/^NAN_API_KEY=(.*)$/m)?.[1].trim().replace(/^["']|["']$/g, '') : '') || ''
const db = {}, u = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'prueba@studianta.test', user_metadata: {}, app_metadata: {}, created_at: new Date().toISOString() }
sembrar(db, u.id)
let sinAlbum = false, sinFichas = false
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const sesion = () => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp, email: u.email })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: u } }
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
http.createServer(async (q, r) => {
  const url = new URL(q.url, 'http://x'); const da = (c, j) => { r.writeHead(c, { ...H, 'content-type': 'application/json' }); r.end(j === undefined ? '' : JSON.stringify(j)) }
  if (q.method === 'OPTIONS') return da(200, {})
  const trozos = []; for await (const x of q) trozos.push(x)
  let b; try { b = JSON.parse(Buffer.concat(trozos).toString()) } catch {}
  if (url.pathname === '/_db') return da(200, db)
  if (url.pathname === '/_album') { sinAlbum = url.search === '?no'; return da(200, { sinAlbum }) } // como si faltara correr supabase/album.sql
  if (url.pathname === '/_fichas') { sinFichas = url.search === '?no'; return da(200, { sinFichas }) } // como si faltara supabase/fichas.sql
  if (url.pathname.startsWith('/auth/v1/token')) return b?.password === 'mala123' ? da(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }) : da(200, sesion())
  if (url.pathname === '/auth/v1/signup') return da(200, sesion())
  if (url.pathname === '/auth/v1/user') return /^Bearer .+\.x$/.test(q.headers.authorization ?? '') ? da(200, u) : da(401, { msg: 'no' })
  if (url.pathname === '/auth/v1/logout') return da(204)
  if (url.pathname.startsWith('/storage/v1/object/')) return da(200, { Key: url.pathname })
  const tabla = url.pathname.match(/^\/rest\/v1\/(\w+)/)?.[1]
  if (!tabla) return da(404, { message: 'nada' })
  if (sinAlbum && tabla.startsWith('memor')) return da(404, { code: 'PGRST205', message: 'no existe' })
  if (sinFichas && tabla === 'memories' && (url.searchParams.get('select')?.includes('card') || [b].flat().some((x) => x && 'card' in x))) return da(400, { code: '42703', message: 'column memories.card does not exist' })
  const filas = (db[tabla] ??= []); const fs = [...url.searchParams].filter(([k]) => !['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k))
  const va = (f) => fs.every(([k, v]) => v.startsWith('eq.') ? String(f[k]) === v.slice(3) : v.startsWith('neq.') ? String(f[k]) !== v.slice(4) : v.startsWith('in.') ? v.slice(4, -1).split(',').map((x) => x.replace(/"/g, '')).includes(String(f[k])) : true)
  let out = []
  if (q.method === 'GET') out = filas.filter(va)
  if (q.method === 'POST') for (const x of [b].flat()) { const i = filas.findIndex((f) => f.id === x.id && x.id); const n = { id: randomUUID(), created_at: new Date().toISOString(), ...x }; i < 0 ? filas.push(n) : (filas[i] = { ...filas[i], ...x }); out.push(n) }
  if (q.method === 'PATCH') for (const f of filas.filter(va)) out.push(Object.assign(f, b))
  if (q.method === 'DELETE') { out = filas.filter(va); db[tabla] = filas.filter((f) => !va(f)) }
  da(200, (q.headers.accept ?? '').includes('vnd.pgrst.object') ? out[0] : out)
}).listen(8098, '127.0.0.1')
const h = spawn(process.execPath, ['node_modules/expo/bin/cli', 'serve', '--port', '8099'], { cwd: APP, stdio: 'inherit', env: { ...process.env, NAN_API_KEY: nan, EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:8098', EXPO_PUBLIC_SUPABASE_ANON: 'anon-de-prueba' } })
for (const s of ['SIGTERM', 'SIGINT', 'exit']) process.on(s, () => h.kill())
h.on('exit', () => process.exit())
