import { useEffect, useRef, useState } from 'react'
import { AppState, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { agregar, poner, usar, ver } from '@/lib/almacen'
import { agenda, aro, carta, proximosHitos, racha } from '@/lib/dia'
import { clave, cuando, horaDe, largo, sumar } from '@/lib/fechas'
import type { Animo } from '@/lib/tipos'
import { contestada, SIN_FRASE, tapa, vuelve } from '@/lib/album'
import { avisarNoche } from '@/lib/avisos'
import { Foto, Mural, Pregunta, Semana, usarPiezas, usarSumar } from '@/ui/Album'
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
  const [elegido, setElegido] = useState<string | null>(null)
  // Pasada la medianoche, «hoy» es el día nuevo.
  const antes = useRef(hoy)
  useEffect(() => { if (antes.current !== hoy) { antes.current = hoy; setElegido(null) } }, [hoy])
  const dia = elegido ?? hoy, esHoy = dia === hoy
  const { dias } = usarPiezas()
  const suyas = dias.get(dia) ?? []
  const sumarAlgo = usarSumar(dia)
  const eco = esHoy ? vuelve(dias, hoy) : null
  const a = aro(e, hoy)
  const sellado = !!e.sellos[hoy]
  const sigue = [
    ...agenda(e, hoy).filter((x) => !x.listo && (!x.hora || (x.hasta || x.hora) >= hora)).map((x) => ({ ...x, k: hoy })),
    ...agenda(e, man).filter((x) => !x.listo).map((x) => ({ ...x, k: man })),
  ].slice(0, 5)
  const h = ahora.getHours()
  const saludo = h < 6 ? 'Buenas noches' : h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'
  const r = racha(e.sellos, hoy)
  const hito = proximosHitos(e, hoy, 21)[0]
  const atajos: [string, string, () => void][] = [['foto', 'Fotos', sumarAlgo.fotos], ['pluma', 'Escribir', sumarAlgo.escribir], ['musica', 'Canción', sumarAlgo.enlace], ['donde', 'Lugar', sumarAlgo.enlace]]
  const album = suyas.length ? <Mural ps={suyas} /> : (
    <View style={{ borderRadius: 22, borderWidth: 1.4, borderStyle: 'dashed', borderColor: c.borde, paddingVertical: 20, paddingHorizontal: 10, gap: 14 }}>
      <T tipo="lectura" suave centro>{esHoy ? '¿Qué te querés guardar de hoy?' : 'De este día no hay nada guardado.'}</T>
      <View style={{ flexDirection: 'row' }}>{atajos.map(([i, t, f]) => <Pressable key={t} accessibilityRole="button" accessibilityLabel={t} onPress={() => { toque(); f() }} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}><View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c.hundido, alignItems: 'center', justifyContent: 'center' }}><Icono n={i} t={21} color={c.rosaTinta} /></View><T tipo="nota">{t}</T></Pressable>)}</View>
    </View>
  )
  const tituloDia = `${largo(dia)[0].toUpperCase()}${largo(dia).slice(1)}`
  return (
    <View style={{ flex: 1 }}>
    <Pantalla arriba={dia} titulo={!esHoy ? tituloDia : `${saludo}${e.perfil.nombre ? `, ${e.perfil.nombre.split(' ')[0]}` : ''}`} accion={esHoy ? <BotonIcono n="persona" nombre="Tu perfil" onPress={() => router.push('/perfil')} /> : <Boton clase="texto" onPress={() => setElegido(null)}>Hoy</Boton>}>
      <Semana hoy={hoy} valor={dia} elegir={(k) => setElegido(k === hoy ? null : k)} dias={dias} sellos={e.sellos} />
      {!esHoy && album}
      {esHoy && <>
      <View style={{ paddingBottom: 46 }}>
        <View style={{ backgroundColor: c.papel, borderRadius: 22, borderWidth: 1, borderColor: c.borde, padding: 22, paddingBottom: 66, gap: 12 }}>
          <T tipo="nota" color={c.oroTinta} style={{ fontFamily: F.uiM }}>{tituloDia}</T>
          <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: F.cuerpo, fontSize: 21, lineHeight: 31, color: c.tinta }}>
            {carta(e, hoy, hora).map((x, i) => x.ir
              ? <Text key={i} accessibilityRole="link" onPress={() => { toque(); router.push(x.ir as any) }} style={{ fontFamily: F.cuerpoM, color: c.rosaTinta, textDecorationLine: 'underline' }}>{x.t}</Text> : x.t)}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={sellado ? 'Día sellado. Ver lo que escribiste' : 'Sellar el día'} onPress={() => (sellado ? router.push({ pathname: '/escribir', params: { id: e.sellos[hoy] } }) : setSellar(true))} style={({ pressed }) => ({ position: 'absolute', bottom: 0, alignSelf: 'center', transform: [{ scale: pressed ? 0.95 : 1 }] })}>
          <View style={{ borderRadius: 70, backgroundColor: c.papel }}><Sello t={104} aro={a} apagado={!sellado} /></View>
        </Pressable>
      </View>
      <View style={{ alignItems: 'center', gap: 12, marginTop: -8 }}>
        {sellado ? <T tipo="lectura" suave centro>{r > 1 ? `Día sellado. Van ${r} seguidos.` : 'Día sellado.'}</T> : h >= 18 || h < 6 ? <Boton clase="linea" onPress={() => setSellar(true)}>Sellar el día</Boton> : null}
        <Fila style={{ justifyContent: 'center' }}>
          <Ficha icono={a[0] ? 'listo' : 'libro'} onPress={() => router.push('/enfoque')}>Mente</Ficha>
          <Ficha icono={a[1] ? 'listo' : 'hoja'} onPress={() => setCuerpo(true)}>Cuerpo</Ficha>
          <Ficha icono={a[2] ? 'listo' : 'pluma'} onPress={() => router.push('/escribir')}>Alma</Ficha>
        </Fila>
      </View>
      {album}
      {!contestada(e, hoy) && <Pregunta dia={hoy} />}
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
      {eco && <Pressable accessibilityRole="button" accessibilityLabel={`${eco.texto}: ${largo(eco.dia)}`} onPress={() => { toque(); setElegido(eco.dia) }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 12, backgroundColor: c.papeles[2], opacity: pressed ? 0.8 : 1 })}>
        {tapa(dias.get(eco.dia)) ? <Foto img={tapa(dias.get(eco.dia))!} style={{ width: 76, height: 76, borderRadius: 13 }} /> : <View style={{ width: 52, alignItems: 'center' }}><Icono n="vuelve" t={26} color={c.oroTinta} /></View>}
        <View style={{ flex: 1 }}><T tipo="sub">{eco.texto}</T><T tipo="nota">{largo(eco.dia)}</T></View><Icono n="sigue" t={18} color={c.suave} />
      </Pressable>}
      </>}
      <Hoja abierta={cuerpo} cerrar={() => setCuerpo(false)} titulo="Algo por tu cuerpo">
        <Fila>{CUIDADOS.map((x) => { const mios = e.cuidados[hoy] ?? []; const si = mios.includes(x); return <Ficha key={x} puesta={si} onPress={() => poner({ cuidados: { ...ver().cuidados, [hoy]: si ? mios.filter((z) => z !== x) : [...mios, x] } })}>{x}</Ficha> })}</Fila>
        <Boton onPress={() => setCuerpo(false)}>Listo</Boton>
      </Hoja>
      <Sellar abierta={sellar} cerrar={() => setSellar(false)} hoy={hoy} />
      <View style={{ height: 34 }} />
    </Pantalla>
    {suyas.length || sumarAlgo.guardando ? sumarAlgo.ui : sumarAlgo.hoja}
    </View>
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
    const x = agregar('diario', { date: new Date().toISOString(), mood: animo, content: frase.trim() || SIN_FRASE, isLocked: false, photos: [] })
    poner({ sellos: { ...ver().sellos, [hoy]: x.id } })
    void avisarNoche()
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
