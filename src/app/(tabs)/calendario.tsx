import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { agregar, borrar, cambiar, usar } from '@/lib/almacen'
import { marca } from '@/lib/ciclo'
import { agenda } from '@/lib/dia'
import { clave, largo, leerHora } from '@/lib/fechas'
import type { Evento } from '@/lib/tipos'
import { CampoFecha, Mes } from '@/ui/Fecha'
import { Boton, BotonIcono, Campo, Fila, Hoja, Pantalla, Seccion, T } from '@/ui/piezas'
import { colorDe, F, useTema } from '@/ui/tema'

export default function Calendario() {
  const c = useTema()
  const e = usar((x) => x)
  const hoy = clave()
  const [k, setK] = useState(hoy)
  const [ev, setEv] = useState<Evento | 'nuevo' | null>(null)
  const cosas = agenda(e, k)
  return (
    <Pantalla titulo="Calendario" accion={<BotonIcono n="mas" nombre="Agregar evento" onPress={() => setEv('nuevo')} />}>
      <Mes valor={k} elegir={setK} pintar={(d) => {
        const m = e.ciclo.activo ? marca(e.ciclo, d, hoy) : null
        const xs = agenda(e, d), hito = xs.some((x) => x.tipo === 'hito')
        return <>{hito && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.oro }} />}{xs.some((x) => x.tipo !== 'hito') && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.suave }} />}{m && <View style={{ width: 11, height: 4, borderRadius: 2, backgroundColor: m === 'anotado' ? c.rosa : 'transparent', borderWidth: m === 'previsto' ? 1 : 0, borderColor: c.rosa }} />}</>
      }} />
      <Fila style={{ gap: 16 }}>
        {([[c.oro, 'Examen o entrega'], [c.suave, 'Clases y eventos'], ...(e.ciclo.activo ? [[c.rosa, 'Período']] : [])] as string[][]).map(([col, n]) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: col }} /><T tipo="nota">{n}</T></View>)}
      </Fila>
      <Seccion titulo={largo(k)[0].toUpperCase() + largo(k).slice(1)}>
        {!cosas.length && <T suave>Nada anotado.</T>}
        {cosas.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => { if (x.asignaturaId) router.push(`/asignatura/${x.asignaturaId}`); else if (x.eventoId) setEv(e.eventos.find((y) => y.id === x.eventoId) ?? null); else router.push('/balanza') }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 54, opacity: x.listo ? 0.5 : 1 }}>
            <View style={{ width: 52 }}><T tipo="numero">{x.hora ?? '—'}</T>{x.hasta ? <T tipo="nota">{x.hasta}</T> : null}</View>
            <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: x.tipo === 'hito' ? c.oro : x.color ?? colorDe(x.asignaturaId ?? x.id) }} />
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.uiM }}>{x.titulo}</T>{x.detalle ? <T tipo="nota" numberOfLines={2}>{x.detalle}</T> : null}</View>
          </Pressable>
        ))}
        <Boton clase="linea" icono="mas" onPress={() => setEv('nuevo')}>Agregar algo este día</Boton>
      </Seccion>
      {ev && <HojaEvento ev={ev === 'nuevo' ? null : ev} dia={k} cerrar={() => setEv(null)} />}
    </Pantalla>
  )
}
const COLORES = ['#E35B8F', '#D4AF37', '#9370DB', '#4E8FA8', '#8B5E75']
function HojaEvento({ ev, dia, cerrar }: { ev: Evento | null; dia: string; cerrar: () => void }) {
  const c = useTema()
  const [t, setT] = useState(ev?.title ?? '')
  const [f, setF] = useState(ev?.date ?? dia)
  const [d, setD] = useState(ev?.time?.slice(0, 5) ?? '')
  const [h, setH] = useState(ev?.endTime?.slice(0, 5) ?? '')
  const [n, setN] = useState(ev?._cerrado ? '' : ev?.description ?? '')
  const [col, setCol] = useState(ev?.color ?? COLORES[0])
  const mal = (d && !leerHora(d)) || (h && !leerHora(h))
  const guardar = () => {
    const x = { title: t.trim(), date: f, time: leerHora(d) ?? undefined, endTime: leerHora(h) ?? undefined, description: n.trim() || undefined, color: col, priority: ev?.priority ?? ('low' as const) }
    if (ev) cambiar('eventos', ev.id, x); else agregar('eventos', x)
    cerrar()
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo={ev ? 'Evento' : 'Nuevo evento'}>
      {ev?._cerrado && <T suave>Este evento está cifrado y no se pudo abrir en este teléfono. Editalo desde la web.</T>}
      {!ev?._cerrado && <>
        <Campo rotulo="Qué" value={t} onChangeText={setT} autoFocus={!ev} />
        <CampoFecha rotulo="Cuándo" valor={f} poner={setF} />
        <View style={{ flexDirection: 'row', gap: 12 }}><Campo rotulo="Desde" placeholder="17:00" value={d} onChangeText={setD} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /><Campo rotulo="Hasta" placeholder="18:30" value={h} onChangeText={setH} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /></View>
        {mal ? <T tipo="nota" color={c.peligro}>Escribí la hora así: 17:30</T> : null}
        <Campo rotulo="Nota" value={n} onChangeText={setN} multiline />
        <Fila>{COLORES.map((x, i) => <Pressable key={x} accessibilityRole="radio" accessibilityState={{ checked: col === x }} accessibilityLabel={`Color ${i + 1}`} onPress={() => setCol(x)} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: col === x ? c.tinta : 'transparent', alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: x }} /></Pressable>)}</Fila>
        <Boton apagado={!t.trim() || !!mal} onPress={guardar}>Guardar</Boton>
        {ev && <Boton clase="peligro" icono="basura" onPress={() => { borrar('eventos', ev.id); cerrar() }}>Borrar</Boton>}
      </>}
    </Hoja>
  )
}
