import { useEffect, useState } from 'react'
import { Platform, Pressable, TextInput, View } from 'react-native'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import * as LocalAuthentication from 'expo-local-authentication'
import { agregar, borrar, cambiar, uid, ver } from '@/lib/almacen'
import * as disco from '@/lib/disco'
import { clave, diaDe, largo } from '@/lib/fechas'
import { elegir } from '@/lib/fotos'
import type { Animo } from '@/lib/tipos'
import { Animos } from '@/ui/Animos'
import { Dictar } from '@/ui/Dictar'
import { Icono } from '@/ui/Icono'
import { Boton, BotonIcono, decir, Pantalla, preguntar, Subir, T, Vacio } from '@/ui/piezas'
import { F, useTema } from '@/ui/tema'

export default function Escribir() {
  const c = useTema()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const [e] = useState(() => ver().diario.find((x) => x.id === id))
  const [animo, setAnimo] = useState<Animo | null>(e?.mood ?? null)
  const [t, setT] = useState(e?.content ?? '')
  const [fotos, setFotos] = useState<string[]>(e?.photos ?? [])
  const [candado, setCandado] = useState(e?.isLocked ?? false)
  const [abierta, setAbierta] = useState(!e?.isLocked)
  const abrir = async () => {
    if (Platform.OS === 'web') return setAbierta(true)
    try {
      if (!(await LocalAuthentication.isEnrolledAsync())) return decir('Este teléfono no tiene bloqueo', 'Poné huella, cara o clave en los ajustes del teléfono para abrir las entradas con candado.')
      if ((await LocalAuthentication.authenticateAsync({ promptMessage: 'Abrir esta entrada' })).success) setAbierta(true)
    } catch { decir('No se pudo comprobar que sos vos') }
  }
  useEffect(() => { if (!abierta) void abrir() }, [])
  const sumarFoto = async (de: 'camara' | 'galeria') => { const f = await elegir(de, 1400); if (f) setFotos((v) => [...v, Platform.OS === 'web' ? f.datos : disco.conservar(f.uri, `${uid()}.jpg`)].slice(0, 3)) }
  const guardar = () => {
    const x = { mood: animo ?? ('Equilibrada' as Animo), content: t.trim(), photos: fotos, isLocked: candado }
    if (e) cambiar('diario', e.id, x); else agregar('diario', { ...x, date: new Date().toISOString() })
    router.back()
  }
  const titulo = largo(e ? diaDe(e.date) : clave())
  if (id && !e) return <Pantalla volver titulo="Diario"><Vacio texto="Esta entrada ya no está." /></Pantalla>
  if (e?._cerrado) return <Pantalla volver titulo={titulo}><Vacio texto="Esta entrada está cifrada con tu contraseña de la web y no se pudo abrir en este teléfono. Sigue intacta en studianta.com." /></Pantalla>
  if (!abierta) return <Pantalla volver titulo={titulo}><View style={{ alignItems: 'center', gap: 18, paddingTop: 60 }}><Icono n="candado" t={44} color={c.suave} /><T tipo="lectura" suave centro>Esta entrada tiene candado.</T><Boton onPress={() => void abrir()}>Abrir</Boton></View></Pantalla>
  return (
    <Subir style={{ justifyContent: 'flex-start' }}>
      <Pantalla volver titulo={titulo[0].toUpperCase() + titulo.slice(1)} accion={<BotonIcono n="candado" nombre={candado ? 'Quitar candado' : 'Poner candado'} color={candado ? c.rosaTinta : c.suave} onPress={() => setCandado(!candado)} />}
        pie={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonIcono n="foto" nombre="Agregar foto" color={c.suave} onPress={() => (fotos.length < 3 ? void sumarFoto('galeria') : decir('Hasta tres fotos por entrada'))} /><BotonIcono n="camara" nombre="Sacar foto" color={c.suave} onPress={() => (fotos.length < 3 ? void sumarFoto('camara') : decir('Hasta tres fotos por entrada'))} /><Dictar alTexto={(d) => setT((v) => (v ? `${v.trimEnd()} ${d}` : d))} /><Boton style={{ flex: 1, marginLeft: 8 }} apagado={!t.trim() && !fotos.length} onPress={guardar}>Guardar</Boton></View>}>
        <Animos valor={animo} poner={setAnimo} />
        {candado && <T tipo="nota">Con candado: pide tu huella o clave para abrirla y el Oráculo no la lee.</T>}
        <TextInput accessibilityLabel="Tu entrada" value={t} onChangeText={setT} multiline scrollEnabled={false} autoFocus={!e} placeholder="Querida yo…" placeholderTextColor={c.suave} selectionColor={c.rosa} textAlignVertical="top" style={{ fontFamily: F.cuerpo, fontSize: 21, lineHeight: 32, color: c.tinta, minHeight: 240, outlineStyle: 'none' } as any} />
        {fotos.length > 0 && <View style={{ flexDirection: 'row', gap: 10 }}>{fotos.map((f, i) => <View key={f.slice(-40) + i} style={{ flex: 1, aspectRatio: 0.8, maxWidth: 200 }}><Image source={f} style={{ flex: 1, borderRadius: 16 }} contentFit="cover" /><Pressable accessibilityRole="button" accessibilityLabel="Quitar foto" hitSlop={8} onPress={() => setFotos(fotos.filter((_, j) => j !== i))} style={{ position: 'absolute', top: 6, right: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: c.velo, alignItems: 'center', justifyContent: 'center' }}><Icono n="cerrar" t={16} color="#fff" /></Pressable></View>)}</View>}
        {e && <Boton clase="texto" onPress={() => preguntar('¿Borrar esta entrada?', 'No se puede recuperar.', 'Borrar', () => { borrar('diario', e.id); router.back() })}>Borrar entrada</Boton>}
      </Pantalla>
    </Subir>
  )
}
