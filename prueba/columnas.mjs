// ¿Existen en el Supabase real las columnas que la app escribe? Solo lee la forma: pide cero filas.
import { aFila, TABLA } from '../src/lib/filas.ts'
import { SUPABASE_ANON as k, SUPABASE_URL as u } from '../src/lib/config.ts'
const base = { schedules: [], milestones: [], notes: [], materials: [], tags: [], photos: ['x'], checklist: [], foods: [], brain_food_tags: [] }
const t = Object.fromEntries(Object.keys(aFila).map((c) => [TABLA[c], ['id', c === 'metas' ? 'board_id' : 'user_id', ...Object.keys(aFila[c](base))]]))
Object.assign(t, { profiles: ['id', 'email', 'full_name', 'career', 'institution', 'currency', 'onboarding_completed'], vision_boards: ['id', 'user_id', 'title', 'created_at'], user_encryption_keys: ['user_id', 'encrypted_password', 'encryption_password_configured', 'salt'] })
await Promise.all(Object.entries(t).flatMap(([tabla, cols]) => [...new Set(cols)].map(async (c) => {
  const r = await fetch(`${u}/rest/v1/${tabla}?select=${c}&limit=0`, { headers: { apikey: k, authorization: `Bearer ${k}` } })
  if (!r.ok) console.log('✖', tabla, c, r.status, (await r.text()).slice(0, 140))
})))
console.log('revisadas', Object.entries(t).map(([a, b]) => `${a}:${new Set(b).size}`).join(' '))
