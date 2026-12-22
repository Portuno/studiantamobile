import { AppState, Platform } from 'react-native'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON, SUPABASE_URL } from './config'
import * as disco from './disco'

const guardado = {
  getItem: (k: string) => disco.leer('sesion-' + k.replace(/[^\w-]/g, '_')),
  setItem: (k: string, v: string) => disco.guardar('sesion-' + k.replace(/[^\w-]/g, '_'), v),
  removeItem: (k: string) => disco.quitar('sesion-' + k.replace(/[^\w-]/g, '_')),
}
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: { storage: guardado, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
  global: { headers: { 'x-client-info': 'studianta-movil' } },
})
if (Platform.OS !== 'web') AppState.addEventListener('change', (s) => { if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh() })
