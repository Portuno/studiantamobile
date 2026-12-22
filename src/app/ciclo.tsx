import { useState } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { poner, usar, ver } from '@/lib/almacen'
import { comienzos, FASES, type Fase, leer, marca } from '@/lib/ciclo'
import { clave, cuando, entre, largo, medio } from '@/lib/fechas'
import type { DiaCiclo } from '@/lib/tipos'
import { Mes } from '@/ui/Fecha'
import { Boton, BotonIcono, Campo, Ficha, Fila, Hoja, Pantalla, Seccion, T } from '@/ui/piezas'
import { useTema } from '@/ui/tema'

const SINTOMAS = ['Cólicos', 'Dolor de cabeza', 'Hinchazón', 'Sensibilidad', 'Cansancio', 'Antojos', 'Acné', 'Insomnio', 'Con energía', 'De buen humor', 'Irritable', 'Triste']
export default function Ciclo() {
  const c = useTema()
  const ci = usar((e) => e.ciclo)
  const hoy = clave()
  const [k, setK] = useState(hoy)
  const [ajustes, setAjustes] = useState(false)
  const l = leer(ci, hoy)
  const d = ci.dias[k] ?? {}
  const pon = (x: Partial<DiaCiclo>) => {
    const n: DiaCiclo = { ...d, ...x }
    const dias = { ...ver().ciclo.dias }
    if (!n.sangrado && !n.sintomas?.length && !n.nota) delete dias[k]; else dias[k] = n
    poner({ ciclo: { ...ver().ciclo, activo: true, dias } })
  }
  const ini = comienzos(ci)
  return (
    <Pantalla volver titulo="Ciclo" accion={<BotonIcono n="editar" nombre="Ajustar mi ciclo" onPress={() => setAjustes(true)} />}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Rueda dia={l?.dia} total={l?.largo ?? ci.duracion} periodo={ci.periodo} />
        {l ? <><T tipo="lectura" centro style={{ maxWidth: 340 }}>{FASES[l.fase].animo}</T><T suave centro>{l.atraso > 0 ? `Se esperaba ${cuando(l.proximo)}` : `Próximo período: ${cuando(l.proximo)}, cerca del ${medio(l.proximo)}`}</T></> : <T tipo="lectura" suave centro style={{ maxWidth: 330 }}>Marcá en el calendario el primer día de tu último período y empieza la cuenta.</T>}
      </View>
      <Mes valor={k} elegir={(x) => x <= hoy && setK(x)} pintar={(x) => { const m = marca(ci, x, hoy); return m ? <View style={{ width: 16, height: 5, borderRadius: 3, backgroundColor: m === 'anotado' ? c.rosa : 'transparent', borderWidth: m === 'previsto' ? 1 : 0, borderColor: c.rosa }} /> : ci.dias[x] ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.oro }} /> : null }} />
      <Seccion titulo={k === hoy ? 'Hoy' : largo(k)[0].toUpperCase() + largo(k).slice(1)}>
        <T tipo="rotulo" suave>Sangrado</T>
        <Fila>{(['Nada', 'Leve', 'Medio', 'Fuerte'] as const).map((n, i) => <Ficha key={n} puesta={(d.sangrado ?? 0) === i} onPress={() => pon({ sangrado: (i || undefined) as any })}>{n}</Ficha>)}</Fila>
        <T tipo="rotulo" suave>Cómo te sentís</T>
        <Fila>{SINTOMAS.map((s) => { const si = !!d.sintomas?.includes(s); return <Ficha key={s} puesta={si} onPress={() => pon({ sintomas: si ? d.sintomas!.filter((x) => x !== s) : [...(d.sintomas ?? []), s] })}>{s}</Ficha> })}</Fila>
        <Campo key={k} placeholder="Una nota para vos" value={d.nota ?? ''} onChangeText={(t) => pon({ nota: t || undefined })} multiline />
      </Seccion>
      {ini.length > 1 && <Seccion titulo="Tus últimos ciclos">{ini.slice(1).map((x, i) => [ini[i], entre(ini[i], x)] as const).slice(-6).reverse().map(([x, n]) => <View key={x} style={{ flexDirection: 'row' }}><T style={{ flex: 1 }}>Desde el {medio(x)}</T><T tipo="numero" suave>{n} días</T></View>)}</Seccion>}
      <T tipo="nota">Esto queda solo en este teléfono: no se sube a tu cuenta. Las fechas son una estimación por calendario; no sirven como método anticonceptivo. Si algo te preocupa, consultalo con tu ginecóloga.</T>
      <Hoja abierta={ajustes} cerrar={() => setAjustes(false)} titulo="Mi ciclo">
        {([['duracion', 'Cuánto dura tu ciclo', 21, 45], ['periodo', 'Cuántos días dura el período', 2, 10]] as const).map(([q, n, a, b]) => <View key={q} style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T>{n}</T><T tipo="nota">{ci[q]} días</T></View><BotonIcono n="menos" nombre={`Menos: ${n}`} onPress={() => poner({ ciclo: { ...ci, [q]: Math.max(a, ci[q] - 1) } })} /><BotonIcono n="mas" nombre={`Más: ${n}`} onPress={() => poner({ ciclo: { ...ci, [q]: Math.min(b, ci[q] + 1) } })} /></View>)}
        <T tipo="nota">Cuando haya dos períodos anotados, la duración se calcula sola con los tuyos.</T>
        <Boton clase="linea" onPress={() => { poner({ ciclo: { ...ci, activo: !ci.activo } }); setAjustes(false) }}>{ci.activo ? 'No mostrarlo en la carta ni el calendario' : 'Mostrarlo en la carta y el calendario'}</Boton>
      </Hoja>
    </Pantalla>
  )
}
/** El ciclo como una luna: las cuatro fases alrededor y hoy marcado. */
function Rueda({ dia, total, periodo }: { dia?: number; total: number; periodo: number }) {
  const c = useTema()
  const col: Record<Fase, string> = { menstrual: c.rosa, folicular: c.noche ? '#5B5488' : '#F0B7CC', ovulatoria: c.oro, lutea: c.noche ? '#7A748E' : '#B794A6' }
  const ov = total - 14
  const tramos: [Fase, number, number][] = [['menstrual', 0, periodo], ['folicular', periodo, ov - 2], ['ovulatoria', ov - 2, ov + 1], ['lutea', ov + 1, total]]
  const p = (d: number, r: number) => { const a = (d / total) * 2 * Math.PI; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] }
  const f = dia ? tramos.find(([, a, b]) => dia - 0.5 >= a && dia - 0.5 < b)?.[0] ?? 'lutea' : null
  const [x, y] = p(Math.min((dia ?? 1) - 0.5, total), 84)
  return (
    <View style={{ width: 232, height: 232, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={232} height={232} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
        {tramos.filter(([, a, b]) => b > a).map(([n, a, b]) => { const [x1, y1] = p(a + 0.25, 84), [x2, y2] = p(b - 0.25, 84); return <Path key={n} d={`M${x1} ${y1}A84 84 0 ${(b - a) / total > 0.5 ? 1 : 0} 1 ${x2} ${y2}`} stroke={col[n]} strokeWidth={13} fill="none" /> })}
        {dia && <><Circle cx={x} cy={y} r={11.5} fill={c.papel} /><Circle cx={x} cy={y} r={7} fill={c.tinta} /></>}
      </Svg>
      {dia ? <><T tipo="nota">Día</T><T tipo="grande" style={{ fontSize: 52, lineHeight: 60 }}>{dia}</T><T tipo="sub">{FASES[f!].nombre}</T></> : <T tipo="sub" suave>Sin datos aún</T>}
    </View>
  )
}
