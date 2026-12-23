// Exporta la web apuntando al doble local. Va a dist2 y recién al terminar reemplaza dist.
import { spawnSync } from 'node:child_process'
import { renameSync, rmSync } from 'node:fs'
const r = spawnSync(process.execPath, ['node_modules/expo/bin/cli', 'export', '-p', 'web', '--output-dir', 'dist2'], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:8098', EXPO_PUBLIC_SUPABASE_ANON: 'anon-de-prueba' } })
if (r.status !== 0) process.exit(r.status || 1)
rmSync('dist', { recursive: true, force: true }); renameSync('dist2', 'dist'); console.log('listo')
