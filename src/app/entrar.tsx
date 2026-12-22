import { useEffect, useState } from 'react'
import { Platform, View } from 'react-native'
import { router } from 'expo-router'
import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { poner, ver } from '@/lib/almacen'
import { usarNube } from '@/lib/nube'
import { supabase } from '@/lib/supabase'
import { Aviso, Boton, Campo, Pantalla, T } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'

const enCriollo = (m: string) => /invalid login/i.test(m) ? 'Ese correo y esa contraseña no coinciden.' : /already registered/i.test(m) ? 'Ya hay una cuenta con ese correo. Entrá con tu contraseña.' : /password.*(6|short|least)/i.test(m) ? 'La contraseña necesita al menos 6 caracteres.' : /email.*(invalid|valid)/i.test(m) ? 'Revisá el correo: no parece válido.' : /rate|too many/i.test(m) ? 'Demasiados intentos seguidos. Esperá un minuto.' : /network|fetch/i.test(m) ? 'No hay conexión. Podés seguir sin cuenta y entrar después.' : 'No se pudo entrar. Probá de nuevo.'

export default function Entrar() {
  const nube = usarNube()
  const [nueva, setNueva] = useState(false)
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [va, setVa] = useState<'' | 'correo' | 'google'>('')
  useEffect(() => {
    if (!nube.id) return
    if (!ver().perfil.bienvenida) poner({ perfil: { ...ver().perfil, bienvenida: true } })
    if (router.canGoBack()) router.back(); else router.replace('/')
  }, [nube.id])
  const conCorreo = async () => {
    setError(''); setAviso(''); setVa('correo')
    try {
      const c = { email: correo.trim().toLowerCase(), password: clave }
      const r = nueva ? await supabase.auth.signUp({ ...c, options: { data: { full_name: ver().perfil.nombre } } }) : await supabase.auth.signInWithPassword(c)
      if (r.error) throw r.error
      if (!r.data.session) setAviso('Te mandamos un correo para confirmar la cuenta. Abrilo y después entrá acá.')
    } catch (e: any) { setError(enCriollo(String(e?.message ?? e))) } finally { setVa('') }
  }
  const conGoogle = async () => {
    setError(''); setVa('google')
    try {
      const vuelta = Linking.createURL('entrar')
      const { data, error: e } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: vuelta, skipBrowserRedirect: true } })
      if (e) throw e
      const r = await WebBrowser.openAuthSessionAsync(data.url!, vuelta)
      if (r.type !== 'success') return
      const u = new URL(r.url)
      const codigo = u.searchParams.get('code')
      if (!codigo) throw new Error(u.searchParams.get('error_description') ?? 'sin código')
      const x = await supabase.auth.exchangeCodeForSession(codigo)
      if (x.error) throw x.error
    } catch (e: any) { setError(enCriollo(String(e?.message ?? e))) } finally { setVa('') }
  }
  return (
    <Pantalla volver titulo="">
      <View style={{ alignItems: 'center', gap: 14 }}><Sello t={92} /><T tipo="titulo" centro>{nueva ? 'Creá tu cuenta' : 'Entrá a tu cuenta'}</T><T tipo="lectura" suave centro style={{ maxWidth: 340 }}>Es la misma de studianta.com. Lo que ya anotaste en este teléfono se suma a tu cuenta.</T></View>
      {Platform.OS !== 'web' && <Boton clase="linea" cargando={va === 'google'} apagado={!!va} onPress={() => void conGoogle()}>Seguir con Google</Boton>}
      <Campo rotulo="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" />
      <Campo rotulo="Contraseña" value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" autoComplete={nueva ? 'new-password' : 'current-password'} textContentType={nueva ? 'newPassword' : 'password'} error={error} />
      {aviso ? <Aviso>{aviso}</Aviso> : null}
      <Boton cargando={va === 'correo'} apagado={!!va || !/\S+@\S+\.\S+/.test(correo.trim()) || clave.length < 6} onPress={() => void conCorreo()}>{nueva ? 'Crear cuenta' : 'Entrar'}</Boton>
      <Boton clase="texto" onPress={() => { setNueva(!nueva); setError('') }}>{nueva ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}</Boton>
    </Pantalla>
  )
}
