/** Elegir un día tocando un mes chico: igual en Android, iPhone y web. */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { clave, cuando, deClave, largo, mesEnSemanas, MESES } from '@/lib/fechas'
import { Icono } from './Icono'
import { BotonIcono, T, toque } from './piezas'
import { F, useTema } from './tema'

export function Mes({ valor, elegir, pintar, desde }: { valor: string; elegir: (k: string) => void; pintar?: (k: string) => React.ReactNode; desde?: string }) {
  const c = useTema()
  const [m, setM] = useState(() => { const d = deClave(valor); return d.getFullYear() * 12 + d.getMonth() })
  const anio = Math.floor(m / 12), mes = m % 12, hoy = clave()
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T tipo="sub" style={{ flex: 1 }}>{MESES[mes][0].toUpperCase() + MESES[mes].slice(1)}{anio === new Date().getFullYear() ? '' : ` ${anio}`}</T>
        <BotonIcono n="atras" nombre="Mes anterior" onPress={() => setM(m - 1)} /><BotonIcono n="sigue" nombre="Mes siguiente" onPress={() => setM(m + 1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <T key={d} tipo="nota" centro style={{ flex: 1 }}>{d}</T>)}</View>
      {mesEnSemanas(anio, mes).map((s) => (
        <View key={s[0]} style={{ flexDirection: 'row' }}>{s.map((k) => {
          const fuera = deClave(k).getMonth() !== mes, si = k === valor, no = !!desde && k < desde
          return (
            <Pressable key={k} disabled={no} accessibilityRole="button" accessibilityLabel={largo(k)} accessibilityState={{ selected: si }} onPress={() => { toque(); elegir(k); const d = deClave(k); setM(d.getFullYear() * 12 + d.getMonth()) }} style={{ flex: 1, alignItems: 'center', minHeight: 48, paddingTop: 3, opacity: fuera || no ? 0.38 : 1 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: si ? (c.noche ? c.rosa : c.rosaTinta) : 'transparent', borderWidth: k === hoy && !si ? 1.4 : 0, borderColor: c.oro }}>
                <T maxFontSizeMultiplier={1.2} style={{ fontFamily: k === hoy || si ? F.uiB : F.ui }} color={si ? (c.noche ? c.fondo : '#fff') : c.tinta}>{deClave(k).getDate()}</T>
              </View>
              <View style={{ height: 8, flexDirection: 'row', gap: 3, alignItems: 'center' }}>{pintar?.(k)}</View>
            </Pressable>
          )
        })}</View>
      ))}
    </View>
  )
}
export function CampoFecha({ rotulo, valor, poner, desde }: { rotulo: string; valor: string; poner: (k: string) => void; desde?: string }) {
  const c = useTema()
  const [abierto, setAbierto] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <T tipo="rotulo" suave>{rotulo}</T>
      <View style={{ borderRadius: 14, borderWidth: 1.2, borderColor: c.borde, backgroundColor: c.papel, paddingHorizontal: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${rotulo}: ${largo(valor)}`} onPress={() => setAbierto(!abierto)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icono n="calendario" t={18} color={c.suave} /><T style={{ flex: 1 }}>{largo(valor)}</T><T tipo="nota">{cuando(valor)}</T>
        </Pressable>
        {abierto && <Mes valor={valor} desde={desde} elegir={(k) => { poner(k); setAbierto(false) }} />}
      </View>
    </View>
  )
}
