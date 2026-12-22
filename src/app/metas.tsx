import { useState } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { agregar, borrar, cambiar, uid, usar, ver } from '@/lib/almacen'
import * as disco from '@/lib/disco'
import { elegir } from '@/lib/fotos'
import { pedir, SinCuenta } from '@/lib/ia'
import type { Meta } from '@/lib/tipos'
import { Icono } from '@/ui/Icono'
import { Boton, BotonIcono, Campo, decir, golpe, Hoja, Pantalla, preguntar, Seccion, T, toque, Vacio } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { colorDe, useTema } from '@/ui/tema'

export default function Metas() {
  const metas = usar((e) => e.metas)
  const [ab, setAb] = useState<string | null>(null)
  const nueva = () => setAb(agregar('metas', { name: '', description: '', checklist: [], status: 'en_proceso', orden: ver().metas.length }).id)
  const cerrar = () => { const m = ver().metas.find((x) => x.id === ab); if (m && !m.name.trim() && !m.checklist.length && !m.imageUrl) borrar('metas', m.id); setAb(null) }
  const vivas = metas.filter((m) => m.status === 'en_proceso').sort((a, b) => a.orden - b.orden), logradas = metas.filter((m) => m.status === 'conseguido')
  const cols = (xs: Meta[]) => <View style={{ flexDirection: 'row', gap: 12 }}>{[0, 1].map((c) => <View key={c} style={{ flex: 1, gap: 12 }}>{xs.filter((_, i) => i % 2 === c).map((m, i) => <Cuadro key={m.id} m={m} alto={(i + c) % 2 ? 176 : 228} abrir={() => setAb(m.id)} />)}</View>)}</View>
  return (
    <Pantalla volver titulo="Metas" accion={<BotonIcono n="mas" nombre="Nueva meta" onPress={nueva} />}>
      {!metas.length && <Vacio texto="Un viaje, recibirte, mudarte sola. Ponele una foto a lo que querés y partilo en pasos." boton="Primera meta" onPress={nueva} />}
      {vivas.length > 0 && cols(vivas)}
      {logradas.length > 0 && <Seccion titulo="Conseguidas">{cols(logradas)}</Seccion>}
      {ab && metas.some((m) => m.id === ab) && <Editar m={metas.find((m) => m.id === ab)!} cerrar={cerrar} />}
    </Pantalla>
  )
}
function Cuadro({ m, alto, abrir }: { m: Meta; alto: number; abrir: () => void }) {
  const hechos = m.checklist.filter((p) => p.done).length
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${m.name || 'Meta'}, ${hechos} de ${m.checklist.length} pasos`} onPress={() => { toque(); abrir() }} style={{ height: alto, borderRadius: 20, overflow: 'hidden', backgroundColor: colorDe(m.id) }}>
      {m.imageUrl && <Image source={m.imageUrl} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />}
      <LinearGradient colors={['transparent', 'rgba(45,26,38,0.82)']} style={{ flex: 1, justifyContent: 'flex-end', padding: 14, gap: 6 }}>
        <T tipo="sub" color="#fff" numberOfLines={3}>{m.name || 'Sin nombre'}</T>
        {m.checklist.length > 0 && <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' }}><View style={{ height: 4, borderRadius: 2, backgroundColor: '#D4AF37', width: `${(hechos / m.checklist.length) * 100}%` }} /></View>}
      </LinearGradient>
      {m.status === 'conseguido' && <View style={{ position: 'absolute', top: 8, right: 8 }}><Sello t={48} /></View>}
    </Pressable>
  )
}
function Editar({ m, cerrar }: { m: Meta; cerrar: () => void }) {
  const c = useTema()
  const [paso, setPaso] = useState('')
  const [va, setVa] = useState(false)
  const p = (x: Partial<Meta>) => cambiar('metas', m.id, x)
  const foto = async () => { const f = await elegir('galeria', 1200); if (f) p({ imageUrl: Platform.OS === 'web' ? f.datos : disco.conservar(f.uri, `${uid()}.jpg`) }) }
  const sumar = () => { if (paso.trim()) { p({ checklist: [...m.checklist, { id: uid(), text: paso.trim(), done: false }] }); setPaso('') } }
  const ideas = async () => { setVa(true); try { const r = await pedir<{ pasos: string[] }>('pasos', { meta: `${m.name}. ${m.description}` }); cambiar('metas', m.id, (x) => ({ checklist: [...x.checklist, ...r.pasos.map((t) => ({ id: uid(), text: t, done: false }))] })) } catch (x: any) { if (x instanceof SinCuenta) { cerrar(); router.push('/entrar') } else decir('No se pudo', x.message) } finally { setVa(false) } }
  return (
    <Hoja abierta cerrar={cerrar} titulo="Meta">
      <Pressable accessibilityRole="button" accessibilityLabel={m.imageUrl ? 'Cambiar la foto' : 'Poner una foto'} onPress={() => void foto()} style={{ height: 170, borderRadius: 20, overflow: 'hidden', backgroundColor: c.hundido, alignItems: 'center', justifyContent: 'center', gap: 6 }}>{m.imageUrl ? <Image source={m.imageUrl} style={{ position: 'absolute', inset: 0 }} contentFit="cover" /> : <><Icono n="foto" t={28} color={c.suave} /><T tipo="nota">Poner una foto</T></>}</Pressable>
      <Campo rotulo="Qué querés" value={m.name} onChangeText={(t) => p({ name: t })} />
      <Campo rotulo="Por qué te importa (opcional)" value={m.description} onChangeText={(t) => p({ description: t })} multiline />
      <View style={{ gap: 4 }}><T tipo="rotulo" suave>Pasos</T>
        {m.checklist.map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center' }}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: x.done }} onPress={() => { toque(); p({ checklist: m.checklist.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) }) }} style={{ flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 46 }}><View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.6, borderColor: x.done ? c.oro : c.suave, backgroundColor: x.done ? c.oro : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{x.done && <Icono n="listo" t={14} color="#2D1A26" g={2.6} />}</View><T style={{ flex: 1, textDecorationLine: x.done ? 'line-through' : 'none' }} suave={x.done}>{x.text}</T></Pressable><BotonIcono n="cerrar" t={15} color={c.suave} nombre={`Quitar ${x.text}`} onPress={() => p({ checklist: m.checklist.filter((y) => y.id !== x.id) })} /></View>)}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Campo placeholder="Agregar un paso" value={paso} onChangeText={setPaso} onSubmitEditing={sumar} submitBehavior="submit" returnKeyType="done" style={{ flex: 1 }} /><BotonIcono n="mas" nombre="Agregar paso" onPress={sumar} /></View>
        {!m.checklist.length && m.name.trim() ? <Boton clase="texto" icono="ojo" cargando={va} onPress={() => void ideas()}>Proponeme pasos</Boton> : null}
      </View>
      <Boton onPress={() => { if (m.status !== 'conseguido') { p({ status: 'conseguido' }); golpe() } else p({ status: 'en_proceso' }); cerrar() }} clase={m.status === 'conseguido' ? 'linea' : 'lleno'}>{m.status === 'conseguido' ? 'Volver a ponerla en marcha' : 'La conseguí'}</Boton>
      <Boton clase="peligro" icono="basura" onPress={() => preguntar('¿Borrar esta meta?', 'No se puede recuperar.', 'Borrar', () => { borrar('metas', m.id); cerrar() })}>Borrar</Boton>
    </Hoja>
  )
}
