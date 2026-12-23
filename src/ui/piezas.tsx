import { useEffect, useRef, type ReactNode } from 'react'
import { ActivityIndicator, Alert, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useReducedMotion, SlideInDown, FadeIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icono, type NombreIcono } from './Icono'
import { F, useTema } from './tema'

export const toque = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync() }
export const golpe = () => { if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy) }

type Tipo = 'grande' | 'titulo' | 'sub' | 'cuerpo' | 'lectura' | 'nota' | 'rotulo' | 'numero'
const TIPOS: Record<Tipo, TextStyle> = {
  grande: { fontFamily: F.titulo, fontSize: 32, lineHeight: 39 },
  titulo: { fontFamily: F.titulo, fontSize: 23, lineHeight: 29 },
  sub: { fontFamily: F.titulo, fontSize: 18, lineHeight: 24 },
  cuerpo: { fontFamily: F.ui, fontSize: 15, lineHeight: 22 },
  lectura: { fontFamily: F.cuerpo, fontSize: 19, lineHeight: 28 },
  nota: { fontFamily: F.ui, fontSize: 13, lineHeight: 19 },
  rotulo: { fontFamily: F.uiM, fontSize: 13, lineHeight: 18 },
  numero: { fontFamily: F.uiB, fontSize: 15, lineHeight: 21, fontVariant: ['tabular-nums'] },
}
export function T({ tipo = 'cuerpo', suave, color, centro, style, ...p }: TextProps & { tipo?: Tipo; suave?: boolean; color?: string; centro?: boolean }) {
  const c = useTema()
  return <Text maxFontSizeMultiplier={1.5} {...p} style={[TIPOS[tipo], { color: color ?? (suave || tipo === 'nota' ? c.suave : c.tinta) }, centro && { textAlign: 'center' }, style]} />
}
export function Fondo({ children }: { children: ReactNode }) {
  const c = useTema()
  return <LinearGradient colors={[c.fondo, c.fondo2]} style={{ flex: 1 }}>{children}</LinearGradient>
}
/** Una pantalla con su cabecera. `volver`: las que se abren encima. */
/** `arriba`: cuando cambia, la pantalla vuelve al principio. */
export function Pantalla({ titulo, volver, accion, children, fijo, pie, sinScroll, arriba }: { arriba?: string; titulo?: string; volver?: boolean; accion?: ReactNode; children: ReactNode; fijo?: ReactNode; pie?: ReactNode; sinScroll?: boolean }) {
  const s = useSafeAreaInsets()
  const c = useTema()
  const rollo = useRef<React.ComponentRef<typeof ScrollView>>(null), antes = useRef(arriba)
  useEffect(() => { if (antes.current !== arriba) { antes.current = arriba; rollo.current?.scrollTo({ y: 0, animated: false }) } }, [arriba])
  return (
    <Fondo>
      <View style={{ paddingTop: s.top + 6, paddingHorizontal: 20, flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        {(titulo || volver || accion) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 6 }}>
            {volver && <BotonIcono n="atras" nombre="Volver" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -12 }} />}
            <T tipo={volver ? 'titulo' : 'grande'} style={{ flex: 1 }} numberOfLines={volver ? 1 : 2} accessibilityRole="header">{titulo}</T>
            {accion}
          </View>
        )}
        {fijo}
        {sinScroll ? <View style={{ flex: 1 }}>{children}</View> : (
          <ScrollView ref={rollo} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: volver ? s.bottom + 40 : 132, gap: 18 }}>{children}</ScrollView>
        )}
      </View>
      {pie && <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.borde, backgroundColor: c.barra, paddingHorizontal: 16, paddingTop: 10, paddingBottom: s.bottom + 10 }}>{pie}</View>}
    </Fondo>
  )
}
export function Tarjeta({ children, onPress, style, nombre }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; nombre?: string }) {
  const c = useTema()
  const base: ViewStyle = { backgroundColor: c.papel, borderRadius: 20, borderWidth: 1, borderColor: c.borde, padding: 16, gap: 8 }
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={nombre} onPress={() => { toque(); onPress() }} style={({ pressed }) => [base, pressed && { backgroundColor: c.hundido }, style]}>{children}</Pressable>
    : <View style={[base, style]}>{children}</View>
}
export function Boton({ children, onPress, clase = 'lleno', icono, cargando, apagado, style }: { children: string; onPress: () => void; clase?: 'lleno' | 'linea' | 'texto' | 'peligro'; icono?: NombreIcono; cargando?: boolean; apagado?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTema()
  const color = clase === 'lleno' ? c.sobreRosa : clase === 'peligro' ? c.peligro : c.rosaTinta
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(apagado || cargando), busy: !!cargando }} disabled={apagado || cargando} onPress={() => { toque(); onPress() }}
      style={({ pressed }) => [{ minHeight: 50, borderRadius: 25, paddingHorizontal: clase === 'texto' ? 12 : 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: apagado ? 0.45 : pressed ? 0.82 : 1 },
        clase === 'lleno' && { backgroundColor: c.noche ? c.rosa : c.rosaTinta }, (clase === 'linea' || clase === 'peligro') && { borderWidth: 1.2, borderColor: clase === 'peligro' ? c.peligro : c.borde, backgroundColor: c.papel }, style]}>
      {cargando ? <ActivityIndicator color={color} size="small" /> : icono ? <Icono n={icono} t={18} color={color} /> : null}
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.uiB, fontSize: 15, color }}>{children}</Text>
    </Pressable>
  )
}
export function BotonIcono({ n, nombre, onPress, color, style, t = 22 }: { n: NombreIcono; nombre: string; onPress: () => void; color?: string; style?: StyleProp<ViewStyle>; t?: number }) {
  const c = useTema()
  return <Pressable accessibilityRole="button" accessibilityLabel={nombre} hitSlop={4} onPress={() => { toque(); onPress() }} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 }, style]}><Icono n={n} t={t} color={color ?? c.tinta} /></Pressable>
}
export function Campo({ rotulo, error, style, ...p }: TextInputProps & { rotulo?: string; error?: string }) {
  const c = useTema()
  return (
    <View style={[{ gap: 6 }, style as any]}>
      {rotulo && <T tipo="rotulo" suave>{rotulo}</T>}
      <TextInput accessibilityLabel={rotulo ?? p.placeholder} placeholderTextColor={c.suave} selectionColor={c.rosa} maxFontSizeMultiplier={1.4} {...p}
        style={[{ minHeight: 50, borderRadius: 14, borderWidth: 1.2, borderColor: error ? c.peligro : c.borde, backgroundColor: c.papel, color: c.tinta, paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.ui, fontSize: 16 }, p.multiline && { minHeight: 96, textAlignVertical: 'top' }]} />
      {error ? <T tipo="nota" color={c.peligro}>{error}</T> : null}
    </View>
  )
}
export function Ficha({ children, puesta, onPress, icono, color }: { children: string; puesta?: boolean; onPress?: () => void; icono?: NombreIcono; color?: string }) {
  const c = useTema()
  const tinta = puesta ? (c.noche ? c.fondo : '#fff') : c.tinta
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!puesta }} disabled={!onPress} onPress={() => { toque(); onPress?.() }} hitSlop={3}
      style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', gap: 7, alignItems: 'center', borderWidth: 1.2, borderColor: puesta ? 'transparent' : c.borde, backgroundColor: puesta ? color ?? (c.noche ? c.rosa : c.rosaTinta) : c.papel }}>
      {icono && <Icono n={icono} t={16} color={tinta} />}
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.uiM, fontSize: 14, color: tinta }}>{children}</Text>
    </Pressable>
  )
}
export const Fila = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, style]}>{children}</View>
export function Seccion({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  return <View style={{ gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }}><T tipo="sub" style={{ flex: 1 }} accessibilityRole="header">{titulo}</T>{accion}</View>{children}</View>
}
export function Vacio({ texto, boton, onPress }: { texto: string; boton?: string; onPress?: () => void }) {
  return <View style={{ paddingVertical: 22, gap: 14, alignItems: 'center' }}><T tipo="lectura" suave centro style={{ maxWidth: 300 }}>{texto}</T>{boton && onPress && <Boton onPress={onPress} icono="mas">{boton}</Boton>}</View>
}
export const Aviso = ({ children }: { children: string }) => { const c = useTema(); return <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.hundido, borderRadius: 14, padding: 14 }}><T tipo="nota" color={c.tinta}>{children}</T></View> }
/** Hoja que sube desde abajo. */
export function Hoja({ abierta, cerrar, titulo, children }: { abierta: boolean; cerrar: () => void; titulo?: string; children: ReactNode }) {
  const c = useTema()
  const s = useSafeAreaInsets()
  const quieta = useReducedMotion()
  return (
    <Modal visible={abierta} transparent animationType="none" onRequestClose={cerrar} statusBarTranslucent navigationBarTranslucent>
      {abierta && <Subir>
        <Animated.View entering={quieta ? undefined : FadeIn.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: c.velo }]}><Pressable accessibilityLabel="Cerrar" style={{ flex: 1 }} onPress={() => { Keyboard.dismiss(); cerrar() }} /></Animated.View>
        <Animated.View entering={quieta ? undefined : SlideInDown.duration(260)} style={{ maxHeight: '90%', width: '100%', maxWidth: 620, alignSelf: 'center', backgroundColor: c.fondo, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: c.borde }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.borde, marginTop: 10 }} />
          {titulo && <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 10, paddingTop: 6 }}><T tipo="titulo" style={{ flex: 1 }} accessibilityRole="header">{titulo}</T><BotonIcono n="cerrar" nombre="Cerrar" onPress={cerrar} /></View>}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 22, paddingTop: 12, paddingBottom: s.bottom + 24, gap: 16 }}>{children}</ScrollView>
        </Animated.View>
      </Subir>}
    </Modal>
  )
}
/** Sube el contenido cuando aparece el teclado. */
export function Subir({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const k = useAnimatedKeyboard({ isStatusBarTranslucentAndroid: true, isNavigationBarTranslucentAndroid: true })
  const e = useAnimatedStyle(() => ({ paddingBottom: k.height.value }))
  return <Animated.View style={[{ flex: 1, justifyContent: 'flex-end' }, e, style]}>{children}</Animated.View>
}
/** Pregunta antes de algo que no tiene vuelta. */
export function preguntar(titulo: string, detalle: string, si: string, hacer: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${titulo}\n\n${detalle}`)) hacer(); return }
  Alert.alert(titulo, detalle, [{ text: 'Cancelar', style: 'cancel' }, { text: si, style: 'destructive', onPress: hacer }])
}
export function decir(titulo: string, detalle?: string) { if (Platform.OS === 'web') window.alert(detalle ? `${titulo}\n\n${detalle}` : titulo); else Alert.alert(titulo, detalle) }

/** El texto del Oráculo: párrafos, listas y negrita. */
export function Rico({ children, color, tam = 18 }: { children: string; color?: string; tam?: number }) {
  const c = useTema()
  const tinta = color ?? c.tinta
  const partes = (l: string) => l.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((p, i) =>
    p.startsWith('**') && p.length > 4 ? <Text key={i} style={{ fontFamily: F.cuerpoB }}>{p.slice(2, -2)}</Text> : p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <Text key={i} style={{ fontFamily: F.cuerpoI }}>{p.slice(1, -1)}</Text> : p)
  const base: TextStyle = { fontFamily: F.cuerpo, fontSize: tam, lineHeight: tam * 1.5, color: tinta }
  return (
    <View style={{ gap: 9 }}>
      {children.split(/\n+/).filter((l) => l.trim() && !/^-{3,}$/.test(l.trim())).map((l, i) => {
        const t = l.trim()
        const h = t.match(/^#{1,4}\s+(.*)/)
        if (h) return <Text key={i} selectable style={{ fontFamily: F.titulo, fontSize: tam + 2, lineHeight: tam * 1.6, color: tinta }}>{h[1].replace(/\*\*/g, '')}</Text>
        const li = t.match(/^(?:[-*•]|(\d+)[.)])\s+(.*)/)
        if (li) return <View key={i} style={{ flexDirection: 'row', gap: 9 }}><Text style={[base, { color: c.oroTinta }]}>{li[1] ? `${li[1]}.` : '–'}</Text><Text selectable style={[base, { flex: 1 }]}>{partes(li[2])}</Text></View>
        return <Text key={i} selectable style={base}>{partes(t)}</Text>
      })}
    </View>
  )
}
/** Corre algo una sola vez al abrir. */
export function alAbrir(f: () => void) { const ya = useRef(false); useEffect(() => { if (!ya.current) { ya.current = true; f() } }) }
