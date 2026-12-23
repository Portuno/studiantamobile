import { useEffect, useState } from 'react'
import { AppState, Platform, View } from 'react-native'
import { router, Stack, useRootNavigationState, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import * as LocalAuthentication from 'expo-local-authentication'
import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Marcellus_400Regular } from '@expo-google-fonts/marcellus/400Regular'
import { EBGaramond_400Regular } from '@expo-google-fonts/eb-garamond/400Regular'
import { EBGaramond_500Medium } from '@expo-google-fonts/eb-garamond/500Medium'
import { EBGaramond_600SemiBold } from '@expo-google-fonts/eb-garamond/600SemiBold'
import { EBGaramond_400Regular_Italic } from '@expo-google-fonts/eb-garamond/400Regular_Italic'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { bajar, cargar, usar } from '@/lib/almacen'
import { avisarNoche } from '@/lib/avisos'
import { reintentar } from '@/lib/fichas'
import { arrancarNube, sincronizar } from '@/lib/nube'
import { Boton, Fondo, T } from '@/ui/piezas'
import { Recibir } from '@/ui/Recibir'
import { Sello } from '@/ui/Sello'
import { useTema } from '@/ui/tema'

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync()

export default function Raiz() {
  const [fuentes, falla] = useFonts({ Marcellus_400Regular, EBGaramond_400Regular, EBGaramond_500Medium, EBGaramond_600SemiBold, EBGaramond_400Regular_Italic, Inter_400Regular, Inter_500Medium, Inter_600SemiBold })
  const [listo, setListo] = useState(false)
  useEffect(() => {
    cargar(); setListo(true)
    void arrancarNube().catch(() => {}).finally(reintentar)
    void avisarNoche()
    const s = AppState.addEventListener('change', (x) => { if (x === 'active') { void sincronizar(); void avisarNoche(); reintentar() } else bajar() })
    if (Platform.OS === 'web') window.addEventListener('pagehide', bajar)
    return () => { s.remove(); if (Platform.OS === 'web') window.removeEventListener('pagehide', bajar) }
  }, [])
  const si = listo && (fuentes || !!falla)
  useEffect(() => { if (si && Platform.OS !== 'web') void SplashScreen.hideAsync() }, [si])
  if (!si) return <View style={{ flex: 1, backgroundColor: '#FFF0F5' }} />
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><Adentro /></SafeAreaProvider></GestureHandlerRootView>
}
function Adentro() {
  const c = useTema()
  const bienvenida = usar((e) => e.perfil.bienvenida)
  // La primera vez, todo pasa por la bienvenida; después, la bienvenida no vuelve.
  const donde = useSegments()[0] as string | undefined
  const listo = !!useRootNavigationState()?.key
  const afuera = !bienvenida && donde !== 'bienvenida' && donde !== 'entrar'
  useEffect(() => {
    if (!listo) return
    if (afuera) router.replace('/bienvenida')
    else if (bienvenida && donde === 'bienvenida') router.replace('/')
  }, [listo, afuera, bienvenida, donde])
  useEffect(() => { if (Platform.OS !== 'web') void SystemUI.setBackgroundColorAsync(c.fondo) }, [c.fondo])
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={c.noche ? 'light' : 'dark'} />
      <Candado>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }}>
          <Stack.Screen name="bienvenida" options={{ animation: 'fade' }} />
          <Stack.Screen name="entrar" options={{ presentation: 'modal' }} />
        </Stack>
        {Platform.OS === 'android' && bienvenida && <Recibir />}
        {afuera && <View style={{ position: 'absolute', inset: 0, backgroundColor: c.fondo }} />}
      </Candado>
    </View>
  )
}
/** Con el candado puesto, la app pide huella, cara o clave del teléfono al abrir y al volver después de un minuto. */
function Candado({ children }: { children: React.ReactNode }) {
  const puesto = usar((e) => e.ajustes.candado) && Platform.OS !== 'web'
  const [abierto, setAbierto] = useState(!puesto)
  const pedir = async () => {
    try { if ((await LocalAuthentication.authenticateAsync({ promptMessage: 'Abrir Studianta', cancelLabel: 'Cancelar' })).success) setAbierto(true) } catch {}
  }
  useEffect(() => {
    if (!puesto) { setAbierto(true); return }
    if (!abierto) void pedir()
    let desde = 0
    const s = AppState.addEventListener('change', (x) => {
      if (x === 'background') desde = Date.now()
      else if (x === 'active' && desde) { const lejos = Date.now() - desde > 60_000; desde = 0; if (lejos) { setAbierto(false); void pedir() } }
    })
    return () => s.remove()
  }, [puesto])
  return (
    <>
      {children}
      {!abierto && <View style={{ position: 'absolute', inset: 0 }}><Fondo><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26 }}><Sello t={150} /><T tipo="titulo">Tu carta está cerrada</T><Boton icono="candado" onPress={() => void pedir()}>Abrir</Boton></View></Fondo></View>}
    </>
  )
}
