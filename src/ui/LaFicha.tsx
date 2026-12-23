/** La ficha de lo que mandó: lo que le interesaba primero, después lo demás, y qué hacer con eso. */
import { useState } from 'react'
import { ActivityIndicator, Linking, View } from 'react-native'
import { router } from 'expo-router'
import { agregar, cambiar, uid, usar } from '@/lib/almacen'
import { claseDe } from '@/lib/enlaces'
import { largo, medio } from '@/lib/fechas'
import { pedirFicha, usarEstadoFicha } from '@/lib/fichas'
import type { FichaIA, Recuerdo } from '@/lib/tipos'
import { Icono, type NombreIcono } from './Icono'
import { Boton, Campo, decir, Ficha, Fila, Hoja, Rico, T } from './piezas'
import { papelDe, useTema } from './tema'

export const IDEAS: Record<string, string[]> = {
  video: ['Los pasos', 'Lo más importante', 'Para estudiar', 'Qué usa'], enlace: ['Lo más importante', 'Para estudiar', 'Los pasos', 'Qué lugares nombra', 'Fechas y precios'],
  lugar: ['Qué es', 'Horarios y precios'], cancion: ['De qué habla'], foto: ['Pasalo a texto', 'Qué dice', 'Fechas y lugares'],
}
const NOTA: Partial<Record<FichaIA['fuente'], string>> = { pie: 'Salió del texto de la publicación; el video no lo pude ver.' }
/** El campo de «¿qué te interesa?», con ideas para tocar. */
export function QueInteresa({ clase, valor, cambia, foco }: { clase: string; valor: string; cambia: (t: string) => void; foco?: boolean }) {
  return (
    <View style={{ gap: 10 }}>
      <Campo rotulo="¿Qué te interesa de esto?" placeholder="Opcional" value={valor} onChangeText={cambia} multiline maxLength={500} autoFocus={foco} />
      <Fila>{(IDEAS[clase] ?? IDEAS.enlace).map((t) => <Ficha key={t} puesta={valor === t} onPress={() => cambia(valor === t ? '' : t)}>{t}</Ficha>)}</Fila>
    </View>
  )
}
export const claseDeR = (r: Pick<Recuerdo, 'clase' | 'url'>) => (r.clase === 'enlace' ? claseDe(r.url) : r.clase)
const aNota = (f: FichaIA, url?: string) => [f.respuesta, f.resumen, ...f.secciones.map((s) => `**${s.titulo}**\n${s.puntos.map((p) => `- ${p}`).join('\n')}`), f.datos.map((d) => `- ${d.que}: ${d.valor}`).join('\n'), url].filter(Boolean).join('\n\n')

export function LaFicha({ r }: { r: Recuerdo }) {
  const c = useTema()
  const e = usarEstadoFicha(r)
  const materias = usar((s) => s.asignaturas)
  const [pide, setPide] = useState(false), [q, setQ] = useState(r.pedido ?? ''), [mat, setMat] = useState(false)
  const agendado = usar((s) => !!r.ficha?.evento && s.eventos.some((x) => x.title === r.ficha!.evento!.titulo && x.date === r.ficha!.evento!.fecha))
  const f = r.ficha, clase = claseDeR(r)
  const abrirHoja = () => { setQ(r.pedido ?? ''); setPide(true) }
  const agendar = () => { const x = f!.evento!; agregar('eventos', { title: x.titulo, description: r.url, date: x.fecha, time: x.hora, color: '#E35B8F', priority: 'low' }) }
  const llevar = (id: string) => { cambiar('asignaturas', id, (a) => ({ notes: [{ id: uid(), title: f!.titulo, content: aNota(f!, r.url), date: new Date().toISOString() }, ...a.notes] })); setMat(false); router.push(`/asignatura/${id}` as any) }
  return (
    <>
      {e === 'haciendo' ? <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 20, backgroundColor: c.hundido }}><ActivityIndicator color={c.rosaTinta} /><T style={{ flex: 1 }}>{r.clase === 'video' ? 'Mirando tu video…' : 'Armando tu ficha…'}</T></View>
        : e ? <View style={{ gap: 12, padding: 18, borderRadius: 20, backgroundColor: c.hundido }}><T>{e.falla}</T><Fila><Ficha onPress={() => pedirFicha(r.id, r.pedido)}>Probar de nuevo</Ficha></Fila></View> : null}
      {f && <View style={{ gap: 16, padding: 20, borderRadius: 22, backgroundColor: papelDe(c, r.id) }}>
        {r.clase !== 'enlace' && <T tipo="sub">{f.titulo}</T>}
        {!!f.respuesta && <View style={{ gap: 5 }}><T tipo="rotulo" color={c.rosaTinta}>{r.pedido ?? 'Lo que te interesaba'}</T><Rico tam={19}>{f.respuesta}</Rico></View>}
        {!!f.resumen && <Rico tam={18}>{f.resumen}</Rico>}
        {f.datos.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>{f.datos.map((d, i) => <View key={i} style={{ width: '50%', paddingRight: 12 }}><T tipo="nota">{d.que}</T><T tipo="rotulo" selectable>{d.valor}</T></View>)}</View>}
        {f.secciones.map((s, i) => <View key={i} style={{ gap: 6 }}><T tipo="sub">{s.titulo}</T><Rico tam={17}>{s.puntos.map((p) => `- ${p}`).join('\n')}</Rico></View>)}
        {!!NOTA[f.fuente] && clase === 'video' && <T tipo="nota">{NOTA[f.fuente]}</T>}
      </View>}
      <Fila>
        {f?.evento && <Ficha icono={agendado ? 'listo' : 'calendario'} puesta={agendado} onPress={agendado ? () => router.navigate('/calendario') : agendar}>{agendado ? 'En tu calendario' : `Agendar el ${medio(f.evento.fecha)}`}</Ficha>}
        {f?.lugares.slice(0, 4).map((l) => <Ficha key={l} icono="donde" onPress={() => { Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l)}`).catch(() => decir('No se pudo abrir el mapa')) }}>{l}</Ficha>)}
        {f && materias.length > 0 && <Ficha icono="libro" onPress={() => setMat(true)}>A una materia</Ficha>}
        {e !== 'haciendo' && <Ficha icono="pluma" onPress={abrirHoja}>{f ? 'Pedir otra cosa' : 'Armar ficha'}</Ficha>}
      </Fila>
      <Hoja abierta={pide} cerrar={() => setPide(false)} titulo={f ? 'Pedir otra cosa' : 'Armar ficha'}>
        <QueInteresa clase={clase} valor={q} cambia={setQ} />
        <Boton onPress={() => { setPide(false); pedirFicha(r.id, q) }}>{f ? 'Rehacer la ficha' : 'Armar'}</Boton>
      </Hoja>
      <Hoja abierta={mat} cerrar={() => setMat(false)} titulo="¿A qué materia?"><Fila>{materias.map((m) => <Ficha key={m.id} icono="libro" onPress={() => llevar(m.id)}>{m.name}</Ficha>)}</Fila></Hoja>
    </>
  )
}
/** Una línea bajo la tarjeta mientras se arma. */
export function Armando({ r }: { r: Recuerdo }) {
  const c = useTema()
  return usarEstadoFicha(r) === 'haciendo' ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ActivityIndicator size="small" color={c.rosaTinta} style={{ transform: [{ scale: 0.7 }] }} /><T tipo="nota" style={{ fontSize: 12 }}>Armando ficha</T></View> : null
}
