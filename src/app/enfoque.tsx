import { useEffect, useState } from 'react'
import { AppState, View } from 'react-native'
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg'
import { poner, uid, usar, ver } from '@/lib/almacen'
import { avisarReloj } from '@/lib/avisos'
import { clave, sumar } from '@/lib/fechas'
import { Boton, Campo, Ficha, Fila, golpe, Pantalla, preguntar, T } from '@/ui/piezas'
import { F, useTema } from '@/ui/tema'

type Reloj = NonNullable<ReturnType<typeof ver>['reloj']>
const pasados = (r: Reloj, t: number) => Math.max(0, (r.pausa ?? t) - r.inicio)
/** Cierra la sesión y la anota (si duró al menos un minuto). */
function cerrarReloj(completa: boolean) {
  const r = ver().reloj
  if (!r) return
  const minutos = completa ? r.minutos : Math.floor(pasados(r, Date.now()) / 60_000)
  // Si terminó con la app cerrada, la sesión es del momento en que terminó.
  const fin = new Date(completa ? Math.min(Date.now(), r.inicio + r.minutos * 60_000) : Date.now())
  poner({ reloj: null, sesiones: minutos >= 1 ? [{ id: uid(), fecha: clave(fin), minutos, asignaturaId: r.asignaturaId, completa }, ...ver().sesiones] : ver().sesiones })
  if (!completa) void avisarReloj(null)
}
export default function Enfoque() {
  const c = useTema()
  const e = usar((x) => x)
  const r = e.reloj
  const [t, setT] = useState(Date.now())
  const [min, setMin] = useState(25)
  const [otro, setOtro] = useState('')
  const [mat, setMat] = useState<string | undefined>()
  const [fin, setFin] = useState<number | null>(null)
  useEffect(() => {
    if (!r || r.pausa) return
    const i = setInterval(() => setT(Date.now()), 500)
    const s = AppState.addEventListener('change', (x) => x === 'active' && setT(Date.now()))
    return () => { clearInterval(i); s.remove() }
  }, [r])
  const total = (r?.minutos ?? min) * 60_000
  const lleva = r ? Math.min(total, pasados(r, Math.max(t, r.inicio))) : 0
  useEffect(() => { if (r && !r.pausa && lleva >= total) { setFin(r.minutos); cerrarReloj(true); golpe() } }, [lleva, total, r])
  const resta = Math.ceil((total - lleva) / 1000)
  const hoy = clave(), sem = sumar(hoy, -6)
  const deHoy = e.sesiones.filter((s) => s.fecha === hoy).reduce((a, s) => a + s.minutos, 0)
  const deSemana = e.sesiones.filter((s) => s.fecha >= sem).reduce((a, s) => a + s.minutos, 0)
  const bonito = (n: number) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60}` : ''}`)
  const empezar = (m = min) => { setFin(null); const ini = Date.now(); setT(ini); poner({ reloj: { inicio: ini, minutos: m, asignaturaId: mat } }); void avisarReloj(ini + m * 60_000) }
  const pausar = () => {
    if (!r) return
    if (r.pausa) { const ini = r.inicio + (Date.now() - r.pausa); setT(Date.now()); poner({ reloj: { ...r, inicio: ini, pausa: undefined } }); void avisarReloj(ini + r.minutos * 60_000) } else { poner({ reloj: { ...r, pausa: Date.now() } }); void avisarReloj(null) }
  }
  return (
    <Pantalla volver titulo="Enfoque">
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Arena p={fin ? 1 : lleva / total} cae={!!r && !r.pausa} />
        <T accessibilityRole="timer" style={{ fontFamily: F.cuerpoM, fontSize: 60, lineHeight: 66, fontVariant: ['tabular-nums'] }}>{String(Math.floor(resta / 60)).padStart(2, '0')}:{String(resta % 60).padStart(2, '0')}</T>
        {r?.asignaturaId && <T suave>{e.asignaturas.find((a) => a.id === r.asignaturaId)?.name}</T>}
        {fin && !r && <T tipo="lectura" centro>Se terminó la arena: {bonito(fin)} de estudio. Tomate un descanso.</T>}
      </View>
      {r ? <View style={{ flexDirection: 'row', gap: 12 }}><Boton clase="linea" style={{ flex: 1 }} onPress={() => preguntar('¿Terminar ahora?', 'Se guarda el tiempo que ya estudiaste.', 'Terminar', () => cerrarReloj(false))}>Terminar</Boton><Boton style={{ flex: 1 }} onPress={pausar}>{r.pausa ? 'Seguir' : 'Pausar'}</Boton></View> : <>
        <Fila style={{ justifyContent: 'center' }}>{[15, 25, 50, 90].map((m) => <Ficha key={m} puesta={min === m && !otro} onPress={() => { setMin(m); setOtro('') }}>{`${m} min`}</Ficha>)}</Fila>
        <Campo placeholder="Otra cantidad de minutos" value={otro} onChangeText={(x) => { const n = x.replace(/\D/g, '').slice(0, 3); setOtro(n); if (+n >= 1) setMin(Math.min(240, +n)) }} keyboardType="number-pad" />
        {e.asignaturas.some((a) => a.status !== 'Aprobada') && <Fila style={{ justifyContent: 'center' }}>{e.asignaturas.filter((a) => a.status !== 'Aprobada').map((a) => <Ficha key={a.id} puesta={mat === a.id} onPress={() => setMat(mat === a.id ? undefined : a.id)}>{a.name}</Ficha>)}</Fila>}
        <Boton icono="reloj" onPress={() => empezar()}>Dar vuelta el reloj</Boton>
        {fin && <Boton clase="linea" onPress={() => empezar(5)}>Descanso de 5 minutos</Boton>}
      </>}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.borde, paddingTop: 16 }}>{[['Hoy', deHoy], ['Últimos 7 días', deSemana]].map(([n, v]) => <View key={n} style={{ flex: 1, alignItems: 'center' }}><T tipo="titulo" style={{ fontFamily: F.cuerpoM }}>{bonito(v as number)}</T><T tipo="nota">{n}</T></View>)}</View>
    </Pantalla>
  )
}
/** El reloj de arena: la de arriba baja y la de abajo sube a la par del tiempo. */
function Arena({ p, cae }: { p: number; cae: boolean }) {
  const c = useTema()
  const arriba = 'M34 22H126C126 62 92 76 84 100H76C68 76 34 62 34 22Z', abajo = 'M76 100H84C92 124 126 138 126 178H34C34 138 68 124 76 100Z'
  const y1 = 34 + 66 * p, h2 = 60 * p
  return (
    <Svg width={184} height={224} viewBox="0 0 160 200" accessibilityLabel={`Reloj de arena, ${Math.round(p * 100)} por ciento`}>
      <Defs><ClipPath id="a"><Path d={arriba} /></ClipPath><ClipPath id="b"><Path d={abajo} /></ClipPath></Defs>
      <Path d={arriba} fill={c.papel} /><Path d={abajo} fill={c.papel} />
      <G clipPath="url(#a)"><Rect x={30} y={y1} width={100} height={100} fill={c.oro} /><Path d={`M56 ${y1 - 1}Q80 ${y1 + 13} 104 ${y1 - 1}Z`} fill={c.papel} /></G>
      <G clipPath="url(#b)"><Path d={`M30 178V${178 - h2 * 0.62}Q80 ${178 - h2 * 1.5} 130 ${178 - h2 * 0.62}V178Z`} fill={c.oro} />{cae && p < 1 && <Rect x={79} y={98} width={2} height={80} fill={c.oro} />}</G>
      {[arriba, abajo].map((d) => <Path key={d} d={d} fill="none" stroke={c.rosa} strokeWidth={2.4} strokeLinejoin="round" />)}
      {[10, 178].map((y) => <Rect key={y} x={22} y={y} width={116} height={12} rx={6} fill={c.noche ? c.rosa : c.rosaTinta} />)}
    </Svg>
  )
}
