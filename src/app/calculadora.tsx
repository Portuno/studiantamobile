import { useState } from 'react'
import { View } from 'react-native'
import { usar } from '@/lib/almacen'
import { necesito } from '@/lib/notas'
import { Boton, BotonIcono, Campo, Pantalla, Seccion, T, Tarjeta } from '@/ui/piezas'
import { F } from '@/ui/tema'

const num = (t: string) => { const n = Number(t.replace(',', '.')); return t.trim() && Number.isFinite(n) ? n : null }
const coma = (n: number) => String(n).replace('.', ',')
export default function Notas() {
  const asig = usar((e) => e.asignaturas)
  const [ps, setPs] = useState([{ n: '', p: '30' }, { n: '', p: '30' }, { n: '', p: '40' }])
  const [meta, setMeta] = useState('6')
  const [max, setMax] = useState('10')
  const r = necesito(ps.map((x) => ({ nota: num(x.n), peso: num(x.p) ?? 0 })), num(meta) ?? 0, num(max) ?? 10)
  const suma = ps.reduce((a, x) => a + (num(x.p) ?? 0), 0)
  const con = asig.filter((a) => a.grade)
  const prom = con.length ? Math.round((con.reduce((a, x) => a + x.grade!, 0) / con.length) * 100) / 100 : null
  const cambia = (i: number, x: Partial<{ n: string; p: string }>) => setPs(ps.map((y, j) => (j === i ? { ...y, ...x } : y)))
  return (
    <Pantalla volver titulo="Notas">
      <T tipo="lectura" suave>Poné las notas que ya tenés y dejá vacías las que faltan.</T>
      <Tarjeta style={{ alignItems: 'center', paddingVertical: 22 }}>
        {r.tipo === 'incompleto' && <T tipo="sub" centro>Los pesos suman {coma(suma)} %: tienen que dar 100 %</T>}
        {r.tipo === 'falta' && <><T suave>Necesitás sacar</T><T tipo="grande" style={{ fontFamily: F.cuerpoM, fontSize: 56, lineHeight: 64 }}>{coma(r.nota)}</T><T tipo="nota" centro>en promedio, en lo que te falta rendir</T></>}
        {r.tipo === 'ya' && <><T tipo="titulo">Ya llegaste</T><T tipo="nota">Con lo que tenés alcanza para {meta}</T></>}
        {r.tipo === 'imposible' && <><T tipo="titulo" centro>Con esto no se llega a {meta}</T><T tipo="nota" centro>Lo máximo posible es {coma(r.tope)}. Preguntá si hay recuperatorio.</T></>}
        {r.tipo === 'cerrado' && <><T suave>Tu nota final</T><T tipo="grande" style={{ fontFamily: F.cuerpoM, fontSize: 56, lineHeight: 64 }}>{coma(r.final)}</T></>}
      </Tarjeta>
      <Seccion titulo="Evaluaciones">
        {ps.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><Campo rotulo={`Nota ${i + 1}`} placeholder="Falta" value={x.n} onChangeText={(t) => cambia(i, { n: t })} keyboardType="decimal-pad" style={{ flex: 1 }} /><Campo rotulo="Vale %" value={x.p} onChangeText={(t) => cambia(i, { p: t })} keyboardType="decimal-pad" style={{ flex: 1 }} /><BotonIcono n="cerrar" t={17} nombre={`Quitar nota ${i + 1}`} onPress={() => setPs(ps.filter((_, j) => j !== i))} /></View>)}
        <Boton clase="linea" icono="mas" onPress={() => setPs([...ps, { n: '', p: coma(Math.max(0, 100 - suma)) }])}>Agregar evaluación</Boton>
      </Seccion>
      <View style={{ flexDirection: 'row', gap: 10 }}><Campo rotulo="Quiero llegar a" value={meta} onChangeText={setMeta} keyboardType="decimal-pad" style={{ flex: 1 }} /><Campo rotulo="Nota máxima" value={max} onChangeText={setMax} keyboardType="decimal-pad" style={{ flex: 1 }} /></View>
      {prom !== null && <Seccion titulo="Tu promedio"><T tipo="lectura">{coma(prom)} en {con.length} {con.length === 1 ? 'materia aprobada' : 'materias'}.</T></Seccion>}
    </Pantalla>
  )
}
