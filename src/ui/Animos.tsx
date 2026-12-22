import { Pressable, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import type { Animo } from '@/lib/tipos'
import { Icono } from './Icono'
import { T, toque } from './piezas'
import { ANIMOS, F, useTema } from './tema'

export function Punto({ animo, t = 40 }: { animo: Animo; t?: number }) {
  const a = ANIMOS.find((x) => x.id === animo) ?? ANIMOS[2]
  return <LinearGradient colors={a.colores} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: t, height: t, borderRadius: t / 2, alignItems: 'center', justifyContent: 'center' }}><Icono n={a.icono} t={t * 0.5} color="#fff" g={2} /></LinearGradient>
}
export function Animos({ valor, poner }: { valor: Animo | null; poner: (a: Animo) => void }) {
  const c = useTema()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {ANIMOS.map((a) => (
        <Pressable key={a.id} accessibilityRole="radio" accessibilityState={{ checked: valor === a.id }} accessibilityLabel={a.id} onPress={() => { toque(); poner(a.id) }} style={{ alignItems: 'center', gap: 5, flex: 1, opacity: valor && valor !== a.id ? 0.5 : 1 }}>
          <View style={{ borderRadius: 32, padding: 3, borderWidth: 2, borderColor: valor === a.id ? c.rosaTinta : 'transparent' }}><Punto animo={a.id} t={46} /></View>
          <T tipo="nota" numberOfLines={1} maxFontSizeMultiplier={1} color={valor === a.id ? c.tinta : c.suave} style={{ fontSize: 11.5, fontFamily: valor === a.id ? F.uiB : F.ui }}>{a.id}</T>
        </Pressable>
      ))}
    </View>
  )
}
