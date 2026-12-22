import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { poner, usar, ver } from '@/lib/almacen'
import { clave, sumar } from '@/lib/fechas'
import type { Examen } from '@/lib/tipos'
import { Icono } from '@/ui/Icono'
import { Boton, Pantalla, T, toque, Vacio } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { F, useTema } from '@/ui/tema'

export default function Estudiar() {
  const { asignatura, examen } = useLocalSearchParams<{ asignatura?: string; examen?: string }>()
  const x = usar((e) => e.examenes.find((y) => y.id === examen))
  return examen ? (x ? <Rendir x={x} /> : <Pantalla volver titulo="Examen"><Vacio texto="Este examen ya no está." /></Pantalla>) : <Repasar asignatura={asignatura!} />
}
/** Días hasta que vuelve cada tarjeta según cuántas veces seguidas la supo. */
const SALTOS = [0, 1, 3, 7, 16, 35, 80]
function Repasar({ asignatura }: { asignatura: string }) {
  const c = useTema()
  const mazo = useMemo(() => ver().tarjetas.filter((t) => t.asignaturaId === asignatura && t.proxima <= clave()).sort((a, b) => a.caja - b.caja).slice(0, 25).map((t) => t.id), [asignatura])
  const [cola, setCola] = useState(mazo)
  const [vuelta, setVuelta] = useState(false)
  const t = usar((e) => e.tarjetas.find((y) => y.id === cola[0]))
  const responder = (supo: boolean) => {
    const id = cola[0]
    poner({ tarjetas: ver().tarjetas.map((y) => { if (y.id !== id) return y; const caja = supo ? Math.min(y.caja + 1, SALTOS.length - 1) : 0; return { ...y, caja, proxima: sumar(clave(), supo ? SALTOS[caja] : 0) } }) })
    setVuelta(false)
    // La que no supo vuelve al final de esta misma ronda.
    setCola((q) => (supo ? q.slice(1) : [...q.slice(1), id]))
  }
  if (!t) return <Pantalla volver titulo="Repaso"><View style={{ alignItems: 'center', gap: 16, paddingTop: 50 }}><Sello t={120} /><T tipo="titulo" centro>{mazo.length ? 'Terminaste el repaso' : 'Por hoy no toca ninguna'}</T><T tipo="lectura" suave centro>Las tarjetas vuelven solas cuando conviene repasarlas.</T><Boton onPress={() => router.back()}>Volver a la materia</Boton></View></Pantalla>
  return (
    <Pantalla volver titulo="Repaso" accion={<T tipo="nota">{`Quedan ${cola.length}`}</T>} sinScroll>
      <Pressable accessibilityRole="button" accessibilityHint={vuelta ? undefined : 'Tocá para ver la respuesta'} onPress={() => { toque(); setVuelta(!vuelta) }} style={{ flex: 1, marginVertical: 14, borderRadius: 24, borderWidth: 1, borderColor: vuelta ? c.oro : c.borde, backgroundColor: c.papel, padding: 26, justifyContent: 'center', gap: 20 }}>
        <T tipo={vuelta ? 'cuerpo' : 'titulo'} centro suave={vuelta}>{t.frente}</T>
        {vuelta && <T tipo="lectura" centro style={{ fontSize: 22, lineHeight: 32 }}>{t.dorso}</T>}
        {!vuelta && <T tipo="nota" centro>Pensala y tocá para ver la respuesta</T>}
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 12, paddingBottom: 40 }}>{vuelta ? <><Boton clase="linea" style={{ flex: 1 }} onPress={() => responder(false)}>Todavía no</Boton><Boton style={{ flex: 1 }} onPress={() => responder(true)}>La sabía</Boton></> : <Boton style={{ flex: 1 }} onPress={() => setVuelta(true)}>Ver respuesta</Boton>}</View>
    </Pantalla>
  )
}
function Rendir({ x }: { x: Examen }) {
  const c = useTema()
  const [i, setI] = useState(Math.min(x.respuestas.length, x.preguntas.length - 1))
  const p = x.preguntas[i], r = x.respuestas[i]
  const cambia = (y: Partial<Examen>) => poner({ examenes: ver().examenes.map((z) => (z.id === x.id ? { ...z, ...y } : z)) })
  const bien = x.preguntas.filter((q, j) => x.respuestas[j] === q.correcta).length
  const [ver1, setVer] = useState(false)
  if (x.terminado && !ver1) {
    const n = Math.round((bien / x.preguntas.length) * 100)
    return <Pantalla volver titulo={x.titulo}><View style={{ alignItems: 'center', gap: 14, paddingTop: 30 }}><Sello t={130} apagado={n < 60} /><T tipo="grande">{bien} de {x.preguntas.length}</T><T tipo="lectura" suave centro>{n >= 85 ? 'Lo tenés. Un repaso corto antes del examen y listo.' : n >= 60 ? 'Vas bien. Mirá las que fallaste: ahí está lo que falta.' : 'Mejor hoy que en el parcial. Releé esos temas y probá de nuevo.'}</T></View>
      <Boton onPress={() => { setI(Math.max(0, x.preguntas.findIndex((q, j) => x.respuestas[j] !== q.correcta))); setVer(true) }}>Revisar respuestas</Boton>
      <Boton clase="linea" onPress={() => { cambia({ respuestas: [], terminado: false, fecha: clave() }); setI(0) }}>Hacerlo de nuevo</Boton></Pantalla>
  }
  return (
    <Pantalla volver titulo={`Pregunta ${i + 1} de ${x.preguntas.length}`}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: c.hundido }}><View style={{ height: 4, borderRadius: 2, backgroundColor: c.oro, width: `${((i + (r !== undefined ? 1 : 0)) / x.preguntas.length) * 100}%` }} /></View>
      <T tipo="titulo">{p.pregunta}</T>
      <View style={{ gap: 10 }}>{p.opciones.map((o, j) => {
        const dada = r !== undefined, ok = dada && j === p.correcta, mal = dada && j === r && !ok
        return <Pressable key={j} disabled={dada} accessibilityRole="radio" accessibilityState={{ checked: r === j }} accessibilityLabel={`${o}${ok ? '. Correcta' : mal ? '. Incorrecta' : ''}`} onPress={() => { toque(); const v = [...x.respuestas]; v[i] = j; cambia({ respuestas: v }) }}
          style={({ pressed }) => ({ minHeight: 54, borderRadius: 16, borderWidth: ok || mal ? 2 : 1.2, borderColor: ok ? c.oro : mal ? c.peligro : c.borde, backgroundColor: pressed ? c.hundido : c.papel, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center' })}>
          <T style={{ flex: 1, fontFamily: ok ? F.uiB : F.ui }}>{o}</T>{(ok || mal) && <Icono n={ok ? 'listo' : 'cerrar'} t={18} color={ok ? c.oroTinta : c.peligro} />}
        </Pressable>
      })}</View>
      {r !== undefined && p.porque ? <T tipo="lectura">{p.porque}</T> : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {i > 0 && <Boton clase="linea" style={{ flex: 1 }} onPress={() => setI(i - 1)}>Anterior</Boton>}
        <Boton style={{ flex: 1 }} apagado={r === undefined} onPress={() => { if (i < x.preguntas.length - 1) setI(i + 1); else { if (!x.terminado) cambia({ terminado: true, fecha: clave() }); setVer(false) } }}>{i < x.preguntas.length - 1 ? 'Siguiente' : 'Ver resultado'}</Boton>
      </View>
    </Pantalla>
  )
}
