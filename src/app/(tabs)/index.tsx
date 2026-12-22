import { useEffect, useState } from 'react'
import { AppState, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { agregar, poner, usar, ver } from '@/lib/almacen'
import { agenda, aro, carta, proximosHitos, racha } from '@/lib/dia'
import { clave, cuando, DIAS, deClave, horaDe, largo, sumar } from '@/lib/fechas'
import type { Animo } from '@/lib/tipos'
import { Animos } from '@/ui/Animos'
import { Icono } from '@/ui/Icono'
import { Boton, BotonIcono, Campo, Ficha, Fila, golpe, Hoja, Pantalla, Seccion, T, Tarjeta, toque } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { colorDe, F, useTema } from '@/ui/tema'

const CUIDADOS = ['Dormí bien', 'Me moví', 'Tomé agua', 'Comí tranquila', 'Descansé']
/** La hora, al día: cambia cada minuto y al volver a la app. */
function useAhora() {
  const [t, setT] = useState(() => new Date())
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 60_000)
    const s = AppState.addEventListener('change', (x) => { if (x === 'active') setT(new Date()) })
    return () => { clearInterval(i); s.remove() }
  }, [])
  return t
}
export default function Hoy() {
  const c = useTema()
  const e = usar((x) => x)
  const ahora = useAhora()
  const hoy = clave(ahora), hora = horaDe(ahora), man = sumar(hoy, 1)
  const [sellar, setSellar] = useState(false)
  const [cuerpo, setCuerpo] = useState(false)
  const a = aro(e, hoy)
  const sellado = !!e.sellos[hoy]
  const sigue = [
    ...agenda(e, hoy).filter((x) => !x.listo && (!x.hora || (x.hasta || x.hora) >= hora)).map((x) => ({ ...x, k: hoy })),
    ...agenda(e, man).filter((x) => !x.listo).map((x) => ({ ...x, k: man })),
  ].slice(0, 5)
  const h = ahora.getHours()
  const saludo = h < 6 ? 'Buenas noches' : h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'
  const lunes = sumar(hoy, -((ahora.getDay() + 6) % 7))
  const r = racha(e.sellos, hoy)
  const hito = proximosHitos(e, hoy, 21)[0]
  return (
    <Pantalla titulo={`${saludo}${e.perfil.nombre ? `, ${e.perfil.nombre.split(' ')[0]}` : ''}`} accion={<BotonIcono n="persona" nombre="Tu perfil" onPress={() => router.push('/perfil')} />}>
      <View style={{ paddingBottom: 46 }}>
        <View style={{ backgroundColor: c.papel, borderRadius: 22, borderWidth: 1, borderColor: c.borde, padding: 22, paddingBottom: 66, gap: 12 }}>
          <T tipo="nota" color={c.oroTinta} style={{ fontFamily: F.uiM }}>{largo(hoy)[0].toUpperCase() + largo(hoy).slice(1)}</T>
          <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: F.cuerpo, fontSize: 21, lineHeight: 31, color: c.tinta }}>
            {carta(e, hoy, hora).map((x, i) => x.ir
              ? <Text key={i} accessibilityRole="link" onPress={() => { toque(); router.push(x.ir as any) }} style={{ fontFamily: F.cuerpoM, color: c.rosaTinta, textDecorationLine: 'underline' }}>{x.t}</Text> : x.t)}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={sellado ? 'Día sellado. Ver en el diario' : 'Sellar el día'} onPress={() => (sellado ? router.push({ pathname: '/escribir', params: { id: e.sellos[hoy] } }) : setSellar(true))} style={({ pressed }) => ({ position: 'absolute', bottom: 0, alignSelf: 'center', transform: [{ scale: pressed ? 0.95 : 1 }] })}>
          <View style={{ borderRadius: 70, backgroundColor: c.papel }}><Sello t={104} aro={a} apagado={!sellado} /></View>
        </Pressable>
      </View>
      <View style={{ alignItems: 'center', gap: 12, marginTop: -8 }}>
        {sellado ? <T tipo="lectura" suave centro>{r > 1 ? `Día sellado. Van ${r} seguidos.` : 'Día sellado.'}</T> : <Boton clase="linea" onPress={() => setSellar(true)}>Sellar el día</Boton>}
        <Fila style={{ justifyContent: 'center' }}>
          <Ficha icono={a[0] ? 'listo' : 'libro'} onPress={() => router.push('/enfoque')}>Mente</Ficha>
          <Ficha icono={a[1] ? 'listo' : 'hoja'} onPress={() => setCuerpo(true)}>Cuerpo</Ficha>
          <Ficha icono={a[2] ? 'listo' : 'pluma'} onPress={() => router.push('/escribir')}>Alma</Ficha>
        </Fila>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: 7 }, (_, i) => sumar(lunes, i)).map((k) => (
          <View key={k} accessible accessibilityLabel={`${largo(k)}${e.sellos[k] ? ', sellado' : ''}`} style={{ alignItems: 'center', gap: 5, width: 42 }}>
            <T tipo="nota" color={k === hoy ? c.rosaTinta : c.suave} style={k === hoy && { fontFamily: F.uiB }}>{DIAS[deClave(k).getDay()].slice(0, 3)}</T>
            {e.sellos[k] ? <Sello t={34} /> : <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: k === hoy ? 1.6 : 1, borderStyle: k > hoy ? 'dashed' : 'solid', borderColor: k === hoy ? c.rosa : c.borde, alignItems: 'center', justifyContent: 'center' }}><T tipo="nota">{deClave(k).getDate()}</T></View>}
          </View>
        ))}
      </View>
      {hito && <Tarjeta nombre={`Estudiar para ${hito.titulo}`} onPress={() => router.push({ pathname: '/asignatura/[id]', params: { id: hito.asignaturaId, solapa: 'estudiar' } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}><T tipo="sub">{hito.titulo}</T><T tipo="nota">{hito.tipo} de {hito.asignatura}, {cuando(hito.fecha, hoy)}</T></View>
        <T tipo="rotulo" color={c.rosaTinta}>Estudiar</T><Icono n="sigue" t={18} color={c.rosaTinta} />
      </Tarjeta>}
      {sigue.length > 0 && <Seccion titulo="Lo que sigue">
        <View style={{ gap: 2 }}>{sigue.map((x) => (
          <Pressable key={x.k + x.id} accessibilityRole="button" onPress={() => router.push((x.asignaturaId ? `/asignatura/${x.asignaturaId}` : x.tipo === 'pago' ? '/balanza' : '/calendario') as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 56 }}>
            <T tipo="numero" suave style={{ width: 62 }}>{x.k === hoy ? x.hora ?? 'Hoy' : 'Mañana'}</T>
            <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: x.tipo === 'hito' ? c.oro : x.color ?? colorDe(x.asignaturaId ?? x.id) }} />
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.uiM }}>{x.titulo}</T>{x.detalle || (x.k !== hoy && x.hora) ? <T tipo="nota" numberOfLines={1}>{[x.k !== hoy && x.hora, x.detalle].filter(Boolean).join(' · ')}</T> : null}</View>
          </Pressable>))}</View>
      </Seccion>}
      <Hoja abierta={cuerpo} cerrar={() => setCuerpo(false)} titulo="Algo por tu cuerpo">
        <Fila>{CUIDADOS.map((x) => { const mios = e.cuidados[hoy] ?? []; const si = mios.includes(x); return <Ficha key={x} puesta={si} onPress={() => poner({ cuidados: { ...ver().cuidados, [hoy]: si ? mios.filter((z) => z !== x) : [...mios, x] } })}>{x}</Ficha> })}</Fila>
        <Boton onPress={() => setCuerpo(false)}>Listo</Boton>
      </Hoja>
      <Sellar abierta={sellar} cerrar={() => setSellar(false)} hoy={hoy} />
    </Pantalla>
  )
}
/** El cierre del día: un ánimo, una frase y el sello que cae sobre la carta. */
function Sellar({ abierta, cerrar, hoy }: { abierta: boolean; cerrar: () => void; hoy: string }) {
  const c = useTema()
  const quieta = useReducedMotion()
  const [animo, setAnimo] = useState<Animo | null>(null)
  const [frase, setFrase] = useState('')
  const [hecho, setHecho] = useState(false)
  const escala = useSharedValue(1), opaco = useSharedValue(0.3)
  const est = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }, { rotate: `${(escala.value - 1) * 14}deg` }], opacity: opaco.value }))
  useEffect(() => { if (abierta) { setHecho(false); setAnimo(null); setFrase(''); escala.value = 1; opaco.value = 0.3 } }, [abierta])
  const sellar = () => {
    if (!animo || hecho) return
    setHecho(true)
    const x = agregar('diario', { date: new Date().toISOString(), mood: animo, content: frase.trim() || 'Día sellado.', isLocked: false, photos: [] })
    poner({ sellos: { ...ver().sellos, [hoy]: x.id } })
    opaco.value = 1
    if (!quieta) { escala.value = 2.1; escala.value = withSequence(withTiming(0.92, { duration: 260 }), withSpring(1, { damping: 9 })) }
    setTimeout(golpe, quieta ? 0 : 250)
    setTimeout(cerrar, 1700)
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={hecho ? 'Día sellado' : '¿Cómo fue hoy?'}>
      {!hecho && <Animos valor={animo} poner={setAnimo} />}
      <View style={{ backgroundColor: c.papel, borderRadius: 20, borderWidth: 1, borderColor: c.borde, padding: 16, paddingBottom: 0, gap: 6, marginBottom: 20 }}>
        {hecho ? <T tipo="lectura" centro style={{ paddingVertical: 14 }}>{frase.trim() || 'Hasta mañana.'}</T> : <Campo placeholder="Una frase para acordarte de hoy (opcional)" value={frase} onChangeText={setFrase} multiline maxLength={600} />}
        <View style={{ alignSelf: "center", marginBottom: -20, borderRadius: 56, backgroundColor: c.papel }}><Animated.View style={est}><Sello t={112} /></Animated.View></View>
      </View>
      {!hecho && <Boton apagado={!animo} onPress={sellar}>{animo ? 'Sellar' : 'Elegí cómo te sentiste'}</Boton>}
    </Hoja>
  )
}
