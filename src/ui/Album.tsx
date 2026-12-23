/** El álbum en pantalla: tarjetas, mural de dos columnas, la semana en miniaturas, sumar algo y los cofres. */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { agregar, cambiar, usar, ver } from '@/lib/almacen'
import { columnas, contestada, formaDe, imagenDe, piezas, porDia, preguntaDe, tapa, type Imagen, type Pieza } from '@/lib/album'
import { buscarUrl, claseDe } from '@/lib/enlaces'
import { DIAS, deClave, largo, sumar } from '@/lib/fechas'
import { pedirFicha } from '@/lib/fichas'
import { elegirVarios, guardar, guardarEnlace, usarMedio } from '@/lib/medios'
import { Icono } from './Icono'
import { Armando, claseDeR, QueInteresa } from './LaFicha'
import { Boton, Campo, decir, Ficha, Fila, Hoja, Rico, T, toque } from './piezas'
import { F, papelDe, useTema } from './tema'

export function usarPiezas() {
  const recuerdos = usar((e) => e.recuerdos), diario = usar((e) => e.diario)
  return useMemo(() => { const todas = piezas({ recuerdos, diario }); return { todas, dias: porDia(todas) } }, [recuerdos, diario])
}
export function Foto({ img, style }: { img: Imagen; style?: any }) {
  const c = useTema()
  const u = usarMedio(img.foto, img.ruta)
  return <Image source={u ? { uri: u, cacheKey: img.ruta } : null} style={[{ backgroundColor: c.hundido }, style]} contentFit="cover" transition={120} recyclingKey={img.foto ?? img.ruta} />
}
export const ICONO_ENLACE = { lugar: 'donde', cancion: 'musica', video: 'play', enlace: 'enlace' } as const
/** Un texto para la tarjeta: corto y sin dejar una negrita abierta. */
const asomo = (t: string) => { let s = t.length > 210 ? `${t.slice(0, 200).trimEnd()}…` : t; if ((s.match(/\*\*/g)?.length ?? 0) % 2) s += '**'; return s }
const nombreDe = (p: Pieza) => p.clase === 'texto' ? (p.entrada.isLocked || p.entrada._cerrado ? 'Entrada con candado' : p.entrada.content.replace(/\*/g, '').slice(0, 80) || 'Entrada del diario') : p.recuerdo.nota || p.recuerdo.titulo || { foto: 'Foto', video: 'Video', enlace: 'Enlace' }[p.clase]
export const abrir = (p: Pieza) => router.push({ pathname: p.clase === 'texto' ? '/escribir' : '/recuerdo', params: { id: p.id } })

export const Losa = memo(function Losa({ p, onPress, marcada }: { p: Pieza; onPress?: (p: Pieza) => void; marcada?: boolean }) {
  const c = useTema()
  const img = imagenDe(p)
  const papel = papelDe(c, p.id)
  const cerrada = p.clase === 'texto' && (p.entrada.isLocked || p.entrada._cerrado)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={nombreDe(p)} accessibilityState={marcada === undefined ? undefined : { selected: marcada }} onPress={() => { toque(); (onPress ?? abrir)(p) }}
      style={({ pressed }) => ({ borderRadius: 18, overflow: 'hidden', backgroundColor: papel, opacity: pressed ? 0.8 : 1 })}>
      {p.clase === 'texto' ? <>
        {img && <Foto img={img} style={{ width: '100%', aspectRatio: 1.38 }} />}
        <View style={{ padding: 13 }}>{cerrada
          ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icono n="candado" t={17} color={c.suave} /><T tipo="nota">Con candado</T></View>
          : p.entrada.content ? <Rico tam={15.5}>{asomo(p.entrada.content)}</Rico> : null}</View>
      </> : <>
        {img && <Foto img={img} style={{ width: '100%', aspectRatio: 1 / formaDe(p.recuerdo) }} />}
        {p.clase === 'video' && <View style={[{ alignItems: 'center', justifyContent: 'center' }, img ? { position: 'absolute', right: 9, bottom: p.recuerdo.nota || p.recuerdo.ficha ? undefined : 9, top: p.recuerdo.nota || p.recuerdo.ficha ? 9 : undefined } : { height: 130 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 13, paddingHorizontal: 9, height: 26, backgroundColor: 'rgba(30,14,26,0.62)' }}><Icono n="play" t={11} color="#fff" g={2.4} />{p.recuerdo.segs ? <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.uiM, fontSize: 11.5, color: '#fff' }}>{p.recuerdo.segs}s</Text> : null}</View>
        </View>}
        {p.clase === 'enlace' && <View style={{ padding: 13, gap: 3 }}>
          <T numberOfLines={3} style={{ fontFamily: F.uiM, fontSize: 14, lineHeight: 19 }}>{p.recuerdo.ficha?.titulo || p.recuerdo.titulo || p.recuerdo.sitio || 'Enlace'}</T>
          {!!p.recuerdo.ficha && <T tipo="nota" color={c.tinta} numberOfLines={3} style={{ fontSize: 13, lineHeight: 18 }}>{(p.recuerdo.ficha.respuesta || p.recuerdo.ficha.resumen).replace(/\*/g, '')}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icono n={ICONO_ENLACE[claseDe(p.recuerdo.url)]} t={13} color={c.suave} /><T tipo="nota" numberOfLines={1} style={{ fontSize: 12, flexShrink: 1 }}>{p.recuerdo.sitio}</T></View>
          <Armando r={p.recuerdo} />
        </View>}
        {p.clase !== 'enlace' && !p.recuerdo.nota && !!p.recuerdo.ficha && <T numberOfLines={2} style={{ fontFamily: F.uiM, fontSize: 14, lineHeight: 19, padding: 13, paddingVertical: 10 }}>{p.recuerdo.ficha.titulo}</T>}
        {!!p.recuerdo.nota && <T tipo="lectura" numberOfLines={3} style={{ fontSize: 15.5, lineHeight: 21, padding: 13, paddingTop: p.clase === 'enlace' ? 0 : 10 }}>{p.recuerdo.nota}</T>}
      </>}
      {marcada !== undefined && <View style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#fff', backgroundColor: marcada ? c.rosaTinta : 'rgba(30,14,26,0.4)', alignItems: 'center', justifyContent: 'center' }}>{marcada && <Icono n="listo" t={15} color={c.noche ? c.fondo : '#fff'} g={3} />}</View>}
    </Pressable>
  )
})
export function Mural({ ps, onPress, marcadas }: { ps: Pieza[]; onPress?: (p: Pieza) => void; marcadas?: string[] }) {
  const cols = useMemo(() => columnas(ps), [ps])
  return <View style={{ flexDirection: 'row', gap: 9 }}>{cols.map((col, i) => <View key={i} style={{ flex: 1, gap: 9 }}>{col.map((p) => <Losa key={p.id} p={p} onPress={onPress} marcada={marcadas?.includes(p.id)} />)}</View>)}</View>
}

/** La semana en miniaturas. Se desliza hacia atrás, semana por semana. */
export function Semana({ hoy, valor, elegir, dias, sellos }: { hoy: string; valor: string; elegir: (k: string) => void; dias: Map<string, Pieza[]>; sellos: Record<string, string> }) {
  const c = useTema()
  const ancho = Math.min(useWindowDimensions().width, 620) - 40
  const lunes = sumar(hoy, -((deClave(hoy).getDay() + 6) % 7))
  const semanas = useMemo(() => Array.from({ length: 105 }, (_, i) => sumar(lunes, -7 * i)), [lunes])
  const cual = Math.max(0, semanas.findIndex((s) => s <= valor))
  const [inicio] = useState(cual)
  const tira = useRef<FlatList>(null), puesta = useRef(cual)
  // Si el día elegido está en otra semana (un recuerdo que vuelve, «Hoy»), la tira va hasta ahí.
  useEffect(() => { if (puesta.current !== cual) { puesta.current = cual; tira.current?.scrollToIndex({ index: cual, animated: true }) } }, [cual])
  return (
    <FlatList ref={tira} onMomentumScrollEnd={(e) => { puesta.current = Math.round(e.nativeEvent.contentOffset.x / ancho) }} horizontal inverted pagingEnabled showsHorizontalScrollIndicator={false} data={semanas} keyExtractor={(s) => s} key={ancho} initialNumToRender={2} windowSize={3} initialScrollIndex={inicio}
      getItemLayout={(_, i) => ({ length: ancho, offset: ancho * i, index: i })} style={{ width: ancho, flexGrow: 0 }} extraData={[valor, dias, sellos, c]}
      renderItem={({ item }) => (
        <View style={{ width: ancho, flexDirection: 'row', gap: 6 }}>{Array.from({ length: 7 }, (_, i) => sumar(item, i)).map((k) => {
          const t = tapa(dias.get(k)), algo = dias.has(k), si = k === valor, futuro = k > hoy
          return (
            <Pressable key={k} disabled={futuro} accessibilityRole="button" accessibilityState={{ selected: si, disabled: futuro }} accessibilityLabel={`${largo(k)}${algo ? `, ${dias.get(k)!.length} guardados` : ''}${sellos[k] ? ', sellado' : ''}`} onPress={() => { toque(); elegir(k) }} style={{ flex: 1, alignItems: 'center', gap: 5, opacity: futuro ? 0.45 : 1 }}>
              <T tipo="nota" maxFontSizeMultiplier={1.1} color={si ? c.rosaTinta : c.suave} style={{ fontSize: 12, fontFamily: k === hoy ? F.uiB : F.ui }}>{DIAS[deClave(k).getDay()].slice(0, 3)}</T>
              <View style={{ width: '100%', maxWidth: 58, aspectRatio: 0.78, borderRadius: 15, padding: 2, borderWidth: 2, borderColor: si ? c.rosaTinta : 'transparent' }}>
                <View style={{ flex: 1, borderRadius: 11, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: algo ? papelDe(c, k) : c.papel, borderWidth: t ? 0 : 1, borderColor: c.borde, borderStyle: futuro ? 'dashed' : 'solid' }}>
                  {t && <Foto img={t} style={{ position: 'absolute', inset: 0 }} />}
                  {t ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: 2 }}><Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.uiB, fontSize: 12, color: '#fff', textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 5 }}>{deClave(k).getDate()}</Text></View>
                    : <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.uiM, fontSize: 15, color: c.tinta }}>{deClave(k).getDate()}</Text>}
                </View>
              </View>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: sellos[k] ? c.oro : 'transparent' }} />
            </Pressable>
          )
        })}</View>
      )} />
  )
}

/** El botón de sumar: fotos y videos, algo escrito, un enlace. Lo que entra va al día (y al cofre) que se está mirando. */
export function usarSumar(dia: string, cofre?: string) {
  const c = useTema()
  const s = useSafeAreaInsets()
  const [abierta, setAbierta] = useState(false)
  const [enlace, setEnlace] = useState<string | null>(null), [interes, setInteres] = useState('')
  const [va, setVa] = useState<{ n: number; de: number } | null>(null)
  const pregunta = usar((e) => (contestada(e, dia) ? null : preguntaDe(dia)))
  const alCofre = (ids: string[]) => { if (cofre && ids.length) cambiar('cofres', cofre, (x) => ({ piezas: [...ids, ...x.piezas] })) }
  const cerrar = () => { setAbierta(false); setEnlace(null); setInteres('') }
  const fotos = async (de: 'camara' | 'galeria') => {
    cerrar()
    // En el teléfono, la galería se abre recién cuando la hoja terminó de cerrarse. En la web tiene que ser en el mismo toque.
    if (Platform.OS !== 'web') await new Promise((r) => setTimeout(r, 380))
    let mal = 0
    const ids: string[] = []
    try {
      const xs = await elegirVarios(de)
      for (const [i, x] of xs.entries()) { setVa({ n: i + 1, de: xs.length }); try { ids.push((await guardar(x, dia)).id) } catch { mal++ } }
    } catch { decir('No se pudo abrir la galería') } finally { setVa(null) }
    alCofre(ids.reverse())
    if (mal) decir(mal === 1 ? 'Una no se pudo guardar' : `${mal} no se pudieron guardar`)
  }
  const url = enlace ? buscarUrl(enlace) : null
  const escribir = (p?: string) => { cerrar(); router.push({ pathname: '/escribir', params: { dia, ...(p ? { pregunta: p } : {}), ...(cofre ? { cofre } : {}) } }) }
  const opciones: [string, string, () => void][] = [['foto', 'Fotos y videos', () => void fotos('galeria')], ['camara', 'Cámara', () => void fotos('camara')], ['pluma', 'Escribir', () => escribir()], ['enlace', 'Canción, lugar o enlace', () => setEnlace('')]]
  const hoja = (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={enlace === null ? 'Sumar' : 'Pegá el enlace'}>
      {enlace === null ? <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -5 }}>{opciones.map(([i, t, f], n) => (
          <View key={i} style={{ width: '50%', padding: 5 }}><Pressable accessibilityRole="button" accessibilityLabel={t} onPress={() => { toque(); f() }} style={({ pressed }) => ({ minHeight: 104, borderRadius: 20, padding: 15, justifyContent: 'space-between', backgroundColor: c.papeles[n], opacity: pressed ? 0.75 : 1 })}><Icono n={i} t={26} color={c.rosaTinta} g={1.5} /><T tipo="sub" style={{ fontSize: 17, lineHeight: 22 }}>{t}</T></Pressable></View>))}</View>
        {pregunta && <Pregunta dia={dia} onPress={() => escribir(pregunta)} />}
      </> : <>
        <Campo placeholder="https://" value={enlace} onChangeText={setEnlace} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        {url ? <QueInteresa clase={claseDe(url)} valor={interes} cambia={setInteres} /> : <T tipo="nota">De Instagram, TikTok, YouTube, X, Spotify, Maps o cualquier página.</T>}
        <Boton apagado={!url} onPress={() => { const r = guardarEnlace(url!, dia), k = claseDeR(r); alCofre([r.id]); if (interes.trim() || k === 'enlace' || k === 'video') pedirFicha(r.id, interes); cerrar() }}>Guardar</Boton>
      </>}
    </Hoja>
  )
  const boton = (
    <Pressable accessibilityRole="button" accessibilityLabel={va ? `Guardando ${va.n} de ${va.de}` : 'Sumar algo'} disabled={!!va} onPress={() => { toque(); setAbierta(true) }}
      style={({ pressed }) => ({ position: 'absolute', right: 18, bottom: s.bottom + (cofre ? 22 : 82), minWidth: 58, height: 58, borderRadius: 29, paddingHorizontal: va ? 18 : 0, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: c.noche ? c.rosa : c.rosaTinta, transform: [{ scale: pressed ? 0.93 : 1 }], boxShadow: '0 6px 18px rgba(74,35,62,0.28)' })}>
      {va ? <><ActivityIndicator color={c.sobreRosa} size="small" /><T tipo="rotulo" color={c.sobreRosa}>{va.n} de {va.de}</T></> : <Icono n="mas" t={27} color={c.sobreRosa} g={2.1} />}
    </Pressable>
  )
  return { abrir: () => setAbierta(true), fotos: () => void fotos('galeria'), guardando: !!va, escribir: () => escribir(), enlace: () => { setEnlace(''); setAbierta(true) }, hoja, ui: <>{boton}{hoja}</> }
}
export function Pregunta({ dia, onPress }: { dia: string; onPress?: () => void }) {
  const c = useTema()
  const q = preguntaDe(dia)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Pregunta del día: ${q}`} onPress={() => { toque(); onPress ? onPress() : router.push({ pathname: '/escribir', params: { dia, pregunta: q } }) }} style={({ pressed }) => ({ borderRadius: 20, padding: 18, gap: 6, backgroundColor: c.papeles[1], opacity: pressed ? 0.8 : 1 })}>
      <T tipo="rotulo" color={c.rosaTinta}>Pregunta del día</T><T tipo="lectura" style={{ fontFamily: F.cuerpoM, fontSize: 20, lineHeight: 27 }}>{q}</T>
    </Pressable>
  )
}

/** En qué cofres está una pieza: se prende y se apaga tocando. */
export function EnCofres({ id, abierta, cerrar }: { id: string; abierta: boolean; cerrar: () => void }) {
  const cofres = usar((e) => e.cofres)
  const [nombre, setNombre] = useState('')
  const crear = () => { crearCofre(nombre, [id]); setNombre('') }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Guardar en un cofre">
      {cofres.length > 0 && <Fila>{cofres.filter((x) => !x._cerrado).map((x) => { const si = x.piezas.includes(id); return <Ficha key={x.id} icono={si ? 'listo' : 'cofre'} puesta={si} onPress={() => cambiar('cofres', x.id, { piezas: si ? x.piezas.filter((p) => p !== id) : [id, ...x.piezas] })}>{x.nombre}</Ficha> })}</Fila>}
      <Campo placeholder="Nombre de un cofre nuevo" value={nombre} onChangeText={setNombre} maxLength={40} onSubmitEditing={() => nombre.trim() && crear()} returnKeyType="done" />
      <Boton clase={nombre.trim() ? 'lleno' : 'linea'} onPress={() => (nombre.trim() ? crear() : cerrar())}>{nombre.trim() ? 'Crear y guardar acá' : 'Listo'}</Boton>
    </Hoja>
  )
}
export const crearCofre = (nombre: string, ids: string[] = []) => agregar('cofres', { nombre: nombre.trim(), color: ver().cofres.length % 5, creado: new Date().toISOString(), piezas: ids })
