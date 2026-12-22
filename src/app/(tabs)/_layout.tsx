import { forwardRef, useState } from 'react'
import { Pressable, Text, View, type PressableProps } from 'react-native'
import { router } from 'expo-router'
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usar } from '@/lib/almacen'
import { clave } from '@/lib/fechas'
import { aro } from '@/lib/dia'
import { usarNube } from '@/lib/nube'
import { Icono } from '@/ui/Icono'
import { MODULOS } from '@/ui/modulos'
import { Boton, Hoja, T, toque } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { F, useTema } from '@/ui/tema'

const Solapa = forwardRef<any, TabTriggerSlotProps & PressableProps & { icono: string; nombre: string }>(({ isFocused, icono, nombre, onPress, ...p }, ref) => {
  const c = useTema()
  const color = isFocused ? c.rosaTinta : c.suave
  return (
    <Pressable ref={ref} {...p} accessibilityRole="tab" accessibilityLabel={nombre} accessibilityState={{ selected: isFocused }} onPress={(e) => { toque(); onPress?.(e) }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 54 }}>
      <Icono n={icono} t={22} color={color} g={isFocused ? 2 : 1.6} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: isFocused ? F.uiB : F.uiM, fontSize: 11, color }}>{nombre}</Text>
    </Pressable>
  )
})
export default function Solapas() {
  const c = useTema()
  const s = useSafeAreaInsets()
  const [atanor, setAtanor] = useState(false)
  const e = usar((x) => x)
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.fondo2 }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: s.bottom, paddingHorizontal: 6, paddingTop: 6, backgroundColor: c.barra, borderTopWidth: 1, borderColor: c.borde, borderTopLeftRadius: 26, borderTopRightRadius: 26, flexDirection: 'row', justifyContent: 'center' }}>
          <TabTrigger name="hoy" href="/" asChild><Solapa icono="carta" nombre="Hoy" /></TabTrigger>
          <TabTrigger name="asignaturas" href="/asignaturas" asChild><Solapa icono="libro" nombre="Materias" /></TabTrigger>
          <Pressable accessibilityRole="button" accessibilityLabel="Atanor: abrir todos los módulos" onPress={() => { toque(); setAtanor(true) }} style={({ pressed }) => ({ flex: 1.15, alignItems: 'center', marginTop: -28, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
            <View style={{ backgroundColor: c.barra, borderRadius: 44, padding: 5 }}><Sello t={70} aro={aro(e, clave())} /></View>
          </Pressable>
          <TabTrigger name="calendario" href="/calendario" asChild><Solapa icono="calendario" nombre="Calendario" /></TabTrigger>
          <TabTrigger name="diario" href="/diario" asChild><Solapa icono="pluma" nombre="Diario" /></TabTrigger>
        </View>
      </TabList>
      <Atanor abierta={atanor} cerrar={() => setAtanor(false)} />
    </Tabs>
  )
}
function Atanor({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const c = useTema()
  const ids = usar((e) => e.ajustes.modulos)
  const nube = usarNube()
  const ir = (r: string) => { cerrar(); router.push(r as any) }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Atanor">
      <Pressable accessibilityRole="button" accessibilityLabel="Preguntale al Oráculo" onPress={() => ir('/oraculo')} style={({ pressed }) => ({ borderRadius: 22, padding: 18, backgroundColor: c.noche ? c.hundido : '#2D1A26', opacity: pressed ? 0.9 : 1, flexDirection: 'row', alignItems: 'center', gap: 16 })}>
        <View style={{ flex: 1, gap: 2 }}><T tipo="titulo" color="#FBEFF4">Oráculo</T><T tipo="nota" color="#D9BFCD">Preguntale lo que quieras: sabe qué cursás</T></View>
        <Icono n="ojo" t={30} color="#D4AF37" g={1.4} />
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {MODULOS.filter((m) => ids.includes(m.id)).map((m) => (
          <View key={m.id} style={{ width: '50%', padding: 5 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${m.nombre}. ${m.frase}`} onPress={() => { toque(); ir(m.ruta) }} style={({ pressed }) => ({ minHeight: 118, borderRadius: 20, borderWidth: 1, borderColor: c.borde, backgroundColor: pressed ? c.hundido : c.papel, padding: 14, justifyContent: 'space-between' })}>
              <Icono n={m.icono} t={26} color={c.rosaTinta} g={1.5} />
              <View><T tipo="sub">{m.nombre}</T><T tipo="nota">{m.frase}</T></View>
            </Pressable>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Boton clase="linea" icono="persona" style={{ flex: 1 }} onPress={() => ir('/perfil')}>Tu perfil</Boton>
        {!nube.id && <Boton clase="linea" icono="nube" style={{ flex: 1 }} onPress={() => ir('/entrar')}>Entrar</Boton>}
      </View>
    </Hoja>
  )
}
