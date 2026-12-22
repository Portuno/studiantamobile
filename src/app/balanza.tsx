import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { agregar, borrar, cambiar, usar } from '@/lib/almacen'
import { clave, medio, MESES, sumar } from '@/lib/fechas'
import { pedir, SinCuenta } from '@/lib/ia'
import { leerMonto, mes, plata } from '@/lib/plata'
import type { Movimiento } from '@/lib/tipos'
import { CampoFecha } from '@/ui/Fecha'
import { Aviso, Boton, BotonIcono, Campo, Ficha, Fila, Hoja, Pantalla, Rico, Seccion, T, Tarjeta, Vacio } from '@/ui/piezas'
import { F, useTema } from '@/ui/tema'

const RUBROS = { Egreso: ['Comida', 'Transporte', 'Facultad', 'Hogar', 'Salidas', 'Salud', 'Ropa', 'Otros'], Ingreso: ['Sueldo', 'Mesada', 'Beca', 'Ventas', 'Regalo', 'Otros'] }
const otroMes = (k: string, n: number) => { const [a, m] = k.split('-').map(Number); const t = a * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}` }
export default function Balanza() {
  const c = useTema()
  const e = usar((x) => x)
  const mon = e.perfil.moneda
  const [k, setK] = useState(clave().slice(0, 7))
  const [ed, setEd] = useState<Movimiento | 'nuevo' | null>(null)
  const [lectura, setLectura] = useState('')
  const [va, setVa] = useState(false)
  const [error, setError] = useState('')
  const m = mes(e.movimientos, k)
  const pend = e.movimientos.filter((x) => x.status === 'Pendiente').sort((a, b) => (a.due_date ?? a.date).localeCompare(b.due_date ?? b.date))
  const tope = Math.max(m.entro, m.fijos + m.extras, 1)
  const leer = async () => {
    setVa(true); setError('')
    try { setLectura((await pedir<{ texto: string }>('balanza', { contexto: `Moneda ${mon}. Mes ${k}. Entró ${m.entro}, fijos ${m.fijos}, extras ${m.extras}, queda ${m.queda}.\n${m.del.filter((x) => !x._cerrado).slice(0, 80).map((x) => `${x.date} ${x.type} ${x.amount} ${x.is_extra ? 'extra' : 'fijo'} ${x.tags.join('/')} ${x.description ?? ''}`).join('\n')}` })).texto) } catch (x: any) { if (x instanceof SinCuenta) router.push('/entrar'); else setError(x.message) } finally { setVa(false) }
  }
  const barra = (n: string, v: number, col: string) => <View style={{ gap: 4 }}><View style={{ flexDirection: 'row' }}><T style={{ flex: 1 }}>{n}</T><T tipo="numero">{plata(v, mon)}</T></View><View style={{ height: 8, borderRadius: 4, backgroundColor: c.hundido }}><View style={{ height: 8, borderRadius: 4, width: `${(v / tope) * 100}%`, backgroundColor: col }} /></View></View>
  return (
    <Pantalla volver titulo="Balanza" accion={<BotonIcono n="mas" nombre="Anotar movimiento" onPress={() => setEd('nuevo')} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><BotonIcono n="atras" nombre="Mes anterior" onPress={() => { setK(otroMes(k, -1)); setLectura('') }} /><T centro style={{ flex: 1, fontFamily: F.uiM }}>{MESES[+k.slice(5) - 1]} {k.slice(0, 4)}</T><BotonIcono n="sigue" nombre="Mes siguiente" onPress={() => { setK(otroMes(k, 1)); setLectura('') }} /></View>
      <Tarjeta style={{ gap: 16, padding: 20 }}>
        <View><T tipo="nota">{m.queda >= 0 ? 'Te queda' : 'Gastaste de más'}</T><T tipo="grande" color={m.queda < 0 ? c.peligro : c.tinta} style={{ fontFamily: F.cuerpoM, fontSize: 42, lineHeight: 50 }}>{plata(Math.abs(m.queda), mon)}</T></View>
        {barra('Entró', m.entro, c.oro)}{barra('Gastos fijos', m.fijos, c.suave)}{barra('Extras', m.extras, c.rosa)}
      </Tarjeta>
      <Boton icono="mas" onPress={() => setEd('nuevo')}>Anotar</Boton>
      {pend.length > 0 && <Seccion titulo="Por pagar o cobrar">{pend.slice(0, 8).map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Pressable accessibilityRole="button" style={{ flex: 1, minHeight: 48, justifyContent: 'center' }} onPress={() => setEd(x)}><T style={{ fontFamily: F.uiM }}>{(!x._cerrado && (x.description || x.tags[0])) || 'Movimiento'}</T><T tipo="nota" color={(x.due_date ?? x.date) < clave() ? c.peligro : undefined}>{medio(x.due_date ?? x.date)}, {plata(x.amount, mon)}</T></Pressable><Boton clase="texto" onPress={() => cambiar('movimientos', x.id, { status: 'Completado', date: clave() })}>{x.type === 'Egreso' ? 'Pagado' : 'Cobrado'}</Boton></View>)}</Seccion>}
      {m.del.length > 2 && <Seccion titulo="Una mirada">{lectura ? <Rico>{lectura}</Rico> : <Boton clase="linea" icono="ojo" cargando={va} onPress={() => void leer()}>Que lo mire el Oráculo</Boton>}{error ? <Aviso>{error}</Aviso> : null}</Seccion>}
      {m.etiquetas.length > 1 && <Seccion titulo="En qué se fue">{m.etiquetas.slice(0, 6).map(([n, v]) => <View key={n} style={{ flexDirection: 'row' }}><T style={{ flex: 1 }}>{n}</T><T tipo="numero" suave>{plata(v, mon)}</T></View>)}</Seccion>}
      {m.del.length ? <Seccion titulo="Movimientos">{[...m.del].sort((a, b) => b.date.localeCompare(a.date)).map((x) => <Pressable key={x.id} accessibilityRole="button" onPress={() => setEd(x)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 12 }}><T tipo="nota" style={{ width: 48 }}>{medio(x.date)}</T><View style={{ flex: 1 }}><T numberOfLines={1}>{x._cerrado ? 'Cifrado en la web' : x.description || x.tags[0] || 'Sin nombre'}</T><T tipo="nota">{[x.type === 'Egreso' ? (x.is_extra ? 'Extra' : 'Fijo') : '', !x._cerrado && x.description ? x.tags[0] : '', x.status === 'Pendiente' ? 'pendiente' : ''].filter(Boolean).join(' · ')}</T></View><T tipo="numero" color={x.type === 'Ingreso' ? c.oroTinta : c.tinta}>{x.type === 'Ingreso' ? '+' : '−'}{plata(x.amount, mon)}</T></Pressable>)}</Seccion> : <Vacio texto="Anotá lo que entra y lo que sale. Separar los fijos de los extras alcanza para ver dónde aflojar." />}
      {ed && <Anotar m={ed === 'nuevo' ? null : ed} cerrar={() => setEd(null)} />}
    </Pantalla>
  )
}
function Anotar({ m, cerrar }: { m: Movimiento | null; cerrar: () => void }) {
  const mon = usar((e) => e.perfil.moneda)
  const [tipo, setTipo] = useState<'Ingreso' | 'Egreso'>(m?.type ?? 'Egreso')
  const [monto, setMonto] = useState(m ? String(m.amount).replace('.', ',') : '')
  const [rubro, setRubro] = useState(m?.tags[0] ?? '')
  const [extra, setExtra] = useState(m?.is_extra ?? true)
  const [d, setD] = useState(m?.description ?? '')
  const [f, setF] = useState((m?.due_date ?? m?.date ?? clave()).slice(0, 10))
  const [pend, setPend] = useState(m?.status === 'Pendiente')
  const [medioP, setMedioP] = useState(m?.payment_method ?? 'Débito')
  const v = leerMonto(monto)
  const rubros = rubro && !RUBROS[tipo].includes(rubro) ? [rubro, ...RUBROS[tipo]] : RUBROS[tipo]
  const guardar = () => {
    const x = { type: tipo, amount: v!, payment_method: medioP, is_extra: tipo === 'Egreso' && extra, is_recurring: m?.is_recurring ?? false, tags: rubro ? [rubro, ...(m?.tags.slice(1) ?? [])] : [], status: pend ? ('Pendiente' as const) : ('Completado' as const), due_date: pend ? f : m?.due_date, description: d.trim() || undefined, date: f }
    if (m) cambiar('movimientos', m.id, x); else agregar('movimientos', x)
    cerrar()
  }
  if (m?._cerrado) return <Hoja abierta cerrar={cerrar} titulo="Movimiento cifrado"><T>Está cifrado con tu contraseña de la web y no se pudo abrir en este teléfono.</T></Hoja>
  return (
    <Hoja abierta cerrar={cerrar} titulo={m ? 'Editar' : 'Anotar'}>
      <Fila><Ficha puesta={tipo === 'Egreso'} onPress={() => { setTipo('Egreso'); setRubro('') }}>Gasté</Ficha><Ficha puesta={tipo === 'Ingreso'} onPress={() => { setTipo('Ingreso'); setRubro('') }}>Me entró</Ficha></Fila>
      <Campo rotulo={`Cuánto (${mon})`} value={monto} onChangeText={setMonto} keyboardType="decimal-pad" autoFocus={!m} error={monto && v === null ? 'Escribí un monto, por ejemplo 12,50' : undefined} />
      <Fila>{rubros.map((x) => <Ficha key={x} puesta={rubro === x} onPress={() => setRubro(rubro === x ? '' : x)}>{x}</Ficha>)}</Fila>
      {tipo === 'Egreso' && <View style={{ gap: 6 }}><T tipo="rotulo" suave>Qué clase de gasto</T><Fila><Ficha puesta={!extra} onPress={() => setExtra(false)}>Fijo</Ficha><Ficha puesta={extra} onPress={() => setExtra(true)}>Extra</Ficha></Fila></View>}
      <Campo rotulo="Detalle (opcional)" value={d} onChangeText={setD} />
      <View style={{ gap: 6 }}><T tipo="rotulo" suave>Con qué</T><Fila>{[...new Set([medioP, 'Débito', 'Efectivo', 'Crédito', 'Transferencia'])].filter(Boolean).map((x) => <Ficha key={x} puesta={medioP === x} onPress={() => setMedioP(x)}>{x}</Ficha>)}</Fila></View>
      <Fila><Ficha puesta={!pend} onPress={() => setPend(false)}>Ya está</Ficha><Ficha puesta={pend} onPress={() => { setPend(true); if (f <= clave()) setF(sumar(clave(), 7)) }}>Queda pendiente</Ficha></Fila>
      <CampoFecha rotulo={pend ? 'Vence' : 'Fecha'} valor={f} poner={setF} />
      <Boton apagado={v === null} onPress={guardar}>Guardar</Boton>
      {m && <Boton clase="peligro" icono="basura" onPress={() => { borrar('movimientos', m.id); cerrar() }}>Borrar</Boton>}
    </Hoja>
  )
}
