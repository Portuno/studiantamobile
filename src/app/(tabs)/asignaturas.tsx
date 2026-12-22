import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { agregar, usar, ver } from '@/lib/almacen'
import { proximosHitos } from '@/lib/dia'
import { clave, cuando } from '@/lib/fechas'
import type { Asignatura } from '@/lib/tipos'
import { Boton, BotonIcono, Campo, Hoja, Pantalla, Seccion, T, Vacio } from '@/ui/piezas'
import { colorDe, F, useTema } from '@/ui/tema'

export default function Asignaturas() {
  const e = usar((x) => x)
  const [nueva, setNueva] = useState(false)
  const [nombre, setNombre] = useState('')
  const [profe, setProfe] = useState('')
  const [aula, setAula] = useState('')
  const crear = () => {
    const a = agregar('asignaturas', { name: nombre.trim(), career: ver().perfil.carrera, professor: profe.trim() || undefined, aula: aula.trim() || undefined, status: 'Cursando', absences: 0, maxAbsences: 0, milestones: [], schedules: [], notes: [], materials: [] })
    setNueva(false); setNombre(''); setProfe(''); setAula('')
    router.push(`/asignatura/${a.id}`)
  }
  const grupos: [string, Asignatura[]][] = [['Cursando', e.asignaturas.filter((a) => a.status === 'Cursando')], ['Con final pendiente', e.asignaturas.filter((a) => a.status === 'Final Pendiente')], ['Aprobadas', e.asignaturas.filter((a) => a.status === 'Aprobada')]]
  return (
    <Pantalla titulo="Materias" accion={<BotonIcono n="mas" nombre="Agregar materia" onPress={() => setNueva(true)} />}>
      {!e.asignaturas.length && <Vacio texto="Cargá lo que cursás. Con los horarios y los parciales se arman solos tu calendario y tu carta de cada día." boton="Agregar materia" onPress={() => setNueva(true)} />}
      {grupos.filter(([, xs]) => xs.length).map(([g, xs]) => <Seccion key={g} titulo={g}>{xs.map((a) => <Lomo key={a.id} a={a} />)}</Seccion>)}
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Nueva materia">
        <Campo rotulo="Nombre" value={nombre} onChangeText={setNombre} autoFocus autoCapitalize="sentences" />
        <Campo rotulo="Docente (opcional)" value={profe} onChangeText={setProfe} autoCapitalize="words" />
        <Campo rotulo="Aula (opcional)" value={aula} onChangeText={setAula} />
        <Boton apagado={!nombre.trim()} onPress={crear}>Agregar</Boton>
      </Hoja>
    </Pantalla>
  )
}
/** Cada materia es un libro acostado: el lomo lleva su color. */
function Lomo({ a }: { a: Asignatura }) {
  const c = useTema()
  const h = proximosHitos({ asignaturas: [a] }, clave())[0]
  const cerca = a.maxAbsences > 0 && a.absences >= a.maxAbsences - 1
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/asignatura/${a.id}`)} style={({ pressed }) => ({ flexDirection: 'row', backgroundColor: pressed ? c.hundido : c.papel, borderRadius: 8, borderTopRightRadius: 18, borderBottomRightRadius: 18, borderWidth: 1, borderColor: c.borde, overflow: 'hidden', minHeight: 78 })}>
      <View style={{ width: 16, backgroundColor: colorDe(a.id), justifyContent: 'space-between', paddingVertical: 11 }}>{[0, 1].map((i) => <View key={i} style={{ height: 2, backgroundColor: 'rgba(255,255,255,0.65)' }} />)}</View>
      <View style={{ flex: 1, padding: 14, justifyContent: 'center', gap: 2 }}>
        <T tipo="sub">{a.name}</T>
        <T tipo="nota" color={h ? c.rosaTinta : undefined} style={h && { fontFamily: F.uiM }}>{h ? `${h.titulo}, ${cuando(h.fecha)}` : a.schedules.length ? a.schedules.map((x) => `${x.day.slice(0, 3)} ${x.startTime}`).join(' · ') : a.grade ? `Nota ${a.grade}` : a.professor || 'Sin horarios todavía'}</T>
        {cerca && <T tipo="nota" color={c.peligro}>Llevás {a.absences} de {a.maxAbsences} faltas</T>}
      </View>
    </Pressable>
  )
}
