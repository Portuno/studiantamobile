import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { poner, uid, usar, ver } from '@/lib/almacen'
import { contexto } from '@/lib/contexto'
import { proximosHitos } from '@/lib/dia'
import { clave, cuando } from '@/lib/fechas'
import { elegir } from '@/lib/fotos'
import { conversar } from '@/lib/ia'
import { usarNube } from '@/lib/nube'
import type { Mensaje } from '@/lib/tipos'
import { Dictar } from '@/ui/Dictar'
import { Icono } from '@/ui/Icono'
import { Aviso, Boton, BotonIcono, Ficha, Fila, Pantalla, preguntar, Rico, Subir, T, toque } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { F, useTema } from '@/ui/tema'

export default function Oraculo() {
  const c = useTema()
  const nube = usarNube()
  const { asignatura } = useLocalSearchParams<{ asignatura?: string }>()
  const e = usar((x) => x)
  const a = e.asignaturas.find((x) => x.id === asignatura)
  const charla = e.chat.filter((m) => (m.asignaturaId ?? '') === (asignatura ?? ''))
  const [t, setT] = useState('')
  const [foto, setFoto] = useState<{ uri: string; datos: string } | null>(null)
  const [vivo, setVivo] = useState<string | null>(null)
  const [error, setError] = useState('')
  const lista = useRef<any>(null)
  const abajo = useRef(true)
  const corte = useRef<AbortController | null>(null)
  useEffect(() => () => corte.current?.abort(), [])
  const sumar = (m: Omit<Mensaje, 'id'>) => poner({ chat: [...ver().chat, { ...m, id: uid() }].slice(-300) })
  const enviar = async (texto: string) => {
    const p = texto.trim() || (foto ? 'Mirá esta foto y explicámela.' : '')
    if (!p || vivo !== null) return
    if (!nube.id) { router.push('/entrar'); return }
    const f = foto
    setT(''); setFoto(null); setError(''); abajo.current = true
    const antes = ver().chat.filter((m) => (m.asignaturaId ?? '') === (asignatura ?? ''))
    sumar({ rol: 'user', texto: p, asignaturaId: asignatura })
    setVivo('')
    const k = new AbortController(); corte.current = k
    let ultimo = ''
    try {
      ultimo = await conversar({ mensajes: [...antes.slice(-14), { rol: 'user', texto: p }].map(({ rol, texto: x }) => ({ rol, texto: x })), contexto: contexto(ver(), p, asignatura), imagen: f?.datos }, (x) => { ultimo = x; setVivo(x) }, k.signal)
    } catch (x: any) { if (!k.signal.aborted) { setError(x.message); if (!ultimo) { setT(p); setFoto(f); poner({ chat: ver().chat.slice(0, -1) }) } } }
    if (ultimo.trim()) sumar({ rol: 'assistant', texto: ultimo.trim(), asignaturaId: asignatura })
    setVivo(null)
  }
  const h = proximosHitos(e, clave(), 30)[0]
  const ideas = a ? ['Explicame el tema más difícil', 'Tomame una lección oral', '¿Qué me falta estudiar?'] : [h ? `Ayudame con ${h.titulo} (${cuando(h.fecha)})` : '¿Cómo organizo la semana?', 'No sé por dónde empezar hoy', '¿En qué se me va la plata?']
  return (
    <Subir style={{ justifyContent: 'flex-start' }}>
      <Pantalla volver titulo={a ? a.name : 'Oráculo'} sinScroll accion={charla.length > 0 && vivo === null ? <BotonIcono n="basura" t={19} color={c.suave} nombre="Borrar la charla" onPress={() => preguntar('¿Borrar esta charla?', 'No se puede recuperar.', 'Borrar', () => poner({ chat: ver().chat.filter((m) => (m.asignaturaId ?? '') !== (asignatura ?? '')) }))} /> : undefined}
        pie={<View style={{ gap: 8 }}>
          {foto && <View style={{ flexDirection: 'row' }}><Image source={foto.uri} style={{ width: 64, height: 64, borderRadius: 12 }} /><BotonIcono n="cerrar" t={18} nombre="Quitar foto" onPress={() => setFoto(null)} /></View>}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', borderRadius: 26, borderWidth: 1.2, borderColor: c.borde, backgroundColor: c.papel, padding: 3 }}>
            <BotonIcono n="camara" nombre="Sacar una foto" color={c.suave} onPress={() => void elegir('camara', 1500).then((f) => f && setFoto(f))} />
            <TextInput accessibilityLabel="Tu pregunta" value={t} onChangeText={setT} multiline placeholder="Preguntá lo que quieras" placeholderTextColor={c.suave} selectionColor={c.rosa} style={{ flex: 1, maxHeight: 130, minHeight: 44, paddingVertical: 11, fontFamily: F.ui, fontSize: 16, color: c.tinta, outlineStyle: 'none' } as any} />
            {vivo !== null ? <BotonIcono n="parar" nombre="Frenar la respuesta" color={c.rosaTinta} onPress={() => corte.current?.abort()} />
              : t.trim() || foto ? <Pressable accessibilityRole="button" accessibilityLabel="Enviar" onPress={() => { toque(); void enviar(t) }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.noche ? c.rosa : c.rosaTinta, alignItems: 'center', justifyContent: 'center' }}><Icono n="enviar" t={20} color={c.sobreRosa} g={2.2} /></Pressable>
                : <Dictar alTexto={(d) => setT((v) => (v ? `${v} ${d}` : d))} />}
          </View>
        </View>}>
        <ScrollView ref={lista} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingVertical: 14, flexGrow: 1 }}
          onScroll={({ nativeEvent: n }) => { abajo.current = n.contentOffset.y + n.layoutMeasurement.height > n.contentSize.height - 90 }} scrollEventThrottle={100} onContentSizeChange={() => { if (abajo.current) lista.current?.scrollToEnd({ animated: false }) }}>
          {!charla.length && vivo === null && <View style={{ flex: 1, justifyContent: 'center', gap: 22, alignItems: 'center' }}>
            <Sello t={104} /><T tipo="lectura" centro style={{ maxWidth: 320 }}>{a ? `Leí tus apuntes de ${a.name}. ¿Qué vemos?` : 'Sé qué cursás y qué se te viene. ¿En qué te ayudo?'}</T>
            <Fila style={{ justifyContent: 'center' }}>{ideas.map((x) => <Ficha key={x} onPress={() => void enviar(x)}>{x}</Ficha>)}</Fila>
            {!nube.id && <Boton clase="linea" icono="nube" onPress={() => router.push('/entrar')}>Entrá para preguntarle</Boton>}
          </View>}
          {charla.map((m) => m.rol === 'user'
            ? <View key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: c.hundido, borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 11 }}><T selectable>{m.texto}</T></View>
            : <Rico key={m.id}>{m.texto}</Rico>)}
          {vivo !== null && (vivo ? <Rico>{vivo}</Rico> : <T tipo="lectura" suave accessibilityLiveRegion="polite" style={{ fontFamily: F.cuerpoI }}>Pensando…</T>)}
          {error ? <Aviso>{error}</Aviso> : null}
        </ScrollView>
      </Pantalla>
    </Subir>
  )
}
