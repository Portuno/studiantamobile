import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { agregar, borrar, usar } from '@/lib/almacen'
import { clave, cuando, horaDe } from '@/lib/fechas'
import { elegir } from '@/lib/fotos'
import { pedir, SinCuenta } from '@/lib/ia'
import type { Comida } from '@/lib/tipos'
import { Dictar } from '@/ui/Dictar'
import { Aviso, Boton, BotonIcono, Campo, Ficha, Fila, Hoja, Pantalla, Seccion, T, Tarjeta, Vacio } from '@/ui/piezas'
import { F, useTema } from '@/ui/tema'

const BUENO: Record<string, string> = { omega3: 'Omega 3', antioxidants: 'Antioxidantes', hydration: 'Hidratación', complex_carbs: 'Energía pareja', protein: 'Proteína' }
const RITMO = { low: 'Energía pareja', medium: 'Energía estable', high: 'Sube rápido', spike: 'Sube y baja rápido' }
/** La nutrición de la web, contada como energía para estudiar: los números quedan guardados, pero no se ponen adelante. */
export default function Energia() {
  const c = useTema()
  const comidas = usar((e) => e.comidas)
  const [t, setT] = useState('')
  const [va, setVa] = useState(false)
  const [error, setError] = useState('')
  const [frase, setFrase] = useState('')
  const [ver, setVer] = useState<Comida | null>(null)
  const leer = async (imagen?: string) => {
    setVa(true); setError(''); setFrase('')
    try {
      const r = await pedir('comida', imagen ? { imagen } : { texto: t })
      if (!r.foods.length) { setError('No encontré comida ahí. Contame qué comiste con palabras.'); return }
      const s = (k: string) => Math.round(r.foods.reduce((a: number, f: any) => a + f[k], 0) * 10) / 10
      agregar('comidas', { date: clave(), time: horaDe(), input_type: imagen ? 'photo' : 'text', input_text: imagen ? undefined : t.trim(), foods: r.foods, total_calories: s('calories'), total_protein: s('protein'), total_carbs: s('carbs'), total_fats: s('fats'), estimated_glucose_impact: r.estimated_glucose_impact, energy_score: r.energy_score, brain_food_tags: r.brain_food_tags })
      setT(''); setFrase(r.frase)
    } catch (x: any) { if (x instanceof SinCuenta) router.push('/entrar'); else setError(x.message) } finally { setVa(false) }
  }
  const dias = [...new Set(comidas.map((x) => x.date))].sort().reverse().slice(0, 14)
  return (
    <Pantalla volver titulo="Energía">
      <T tipo="lectura" suave>Contame qué comiste y te digo cómo te va a rendir para estudiar.</T>
      <Campo placeholder="Tostadas con palta y un café" value={t} onChangeText={setT} multiline />
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><BotonIcono n="camara" nombre="Foto de la comida" color={c.suave} onPress={() => void elegir('camara', 1200).then((f) => f && leer(f.datos))} /><Dictar alTexto={(d) => setT((v) => (v ? `${v} ${d}` : d))} /><Boton style={{ flex: 1 }} cargando={va} apagado={!t.trim()} onPress={() => void leer()}>Anotar</Boton></View>
      {frase ? <Tarjeta><T tipo="lectura">{frase}</T></Tarjeta> : null}
      {error ? <Aviso>{error}</Aviso> : null}
      {!comidas.length && !frase && <Vacio texto="Lo que anotes también suma al aro de cuerpo de tu día." />}
      {dias.map((k) => <Seccion key={k} titulo={cuando(k)[0].toUpperCase() + cuando(k).slice(1)}>{comidas.filter((x) => x.date === k).sort((a, b) => b.time.localeCompare(a.time)).map((x) => <Tarjeta key={x.id} onPress={() => setVer(x)}><View style={{ flexDirection: 'row', gap: 10 }}><T tipo="nota" style={{ width: 42 }}>{x.time.slice(0, 5)}</T><View style={{ flex: 1, gap: 5 }}><T style={{ fontFamily: F.uiM }}>{x.input_text || x.foods.map((f) => f.name).join(', ')}</T><View accessibilityLabel={`Energía ${x.energy_score} de 10`} style={{ flexDirection: 'row', gap: 3 }}>{Array.from({ length: 10 }, (_, i) => <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < x.energy_score ? c.oro : c.hundido }} />)}</View><T tipo="nota">{RITMO[x.estimated_glucose_impact]}</T></View></View></Tarjeta>)}</Seccion>)}
      <Hoja abierta={!!ver} cerrar={() => setVer(null)} titulo="Lo que comiste">{ver && <>
        {ver.brain_food_tags.length > 0 && <Fila>{ver.brain_food_tags.map((b) => <Ficha key={b}>{BUENO[b] ?? b}</Ficha>)}</Fila>}
        <View style={{ gap: 6 }}>{ver.foods.map((f, i) => <View key={i} style={{ flexDirection: 'row' }}><T style={{ flex: 1 }}>{f.name}</T><T tipo="nota">{f.quantity} {f.unit}</T></View>)}</View>
        <T tipo="nota">Estimado: proteína {Math.round(ver.total_protein)} g, hidratos {Math.round(ver.total_carbs)} g, grasas {Math.round(ver.total_fats)} g. Son aproximados, no una indicación de nutricionista.</T>
        <Boton clase="peligro" icono="basura" onPress={() => { borrar('comidas', ver.id); setVer(null) }}>Borrar</Boton></>}</Hoja>
    </Pantalla>
  )
}
