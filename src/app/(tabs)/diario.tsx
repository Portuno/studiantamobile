import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { usar } from '@/lib/almacen'
import { deClave, diaDe, largo, MESES } from '@/lib/fechas'
import type { Animo } from '@/lib/tipos'
import { Punto } from '@/ui/Animos'
import { BotonIcono, Campo, Ficha, Fila, Pantalla, Seccion, T, Vacio } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { ANIMOS, useTema } from '@/ui/tema'

export default function Diario() {
  const c = useTema()
  const diario = usar((e) => e.diario)
  const sellos = usar((e) => e.sellos)
  const [q, setQ] = useState('')
  const [an, setAn] = useState<Animo | null>(null)
  const sellados = useMemo(() => new Set(Object.values(sellos)), [sellos])
  const xs = useMemo(() => diario.filter((d) => (!an || d.mood === an) && (!q.trim() || (!d._cerrado && d.content.toLowerCase().includes(q.trim().toLowerCase())))).sort((a, b) => b.date.localeCompare(a.date)), [diario, q, an])
  const meses = [...new Set(xs.map((d) => diaDe(d.date).slice(0, 7)))]
  return (
    <Pantalla titulo="Diario" accion={<BotonIcono n="pluma" nombre="Escribir" onPress={() => router.push('/escribir')} />}>
      {!diario.length && <Vacio texto="Acá quedan tus días sellados y todo lo que quieras escribir. Es tuyo: el Oráculo solo lo mira si le hablás de cómo te sentís, y nunca las entradas con candado." boton="Escribir la primera" onPress={() => router.push('/escribir')} />}
      {diario.length > 4 && <><Campo placeholder="Buscar en tu diario" value={q} onChangeText={setQ} /><Fila>{ANIMOS.map((a) => <Ficha key={a.id} puesta={an === a.id} onPress={() => setAn(an === a.id ? null : a.id)}>{a.id}</Ficha>)}</Fila></>}
      {diario.length > 0 && !xs.length && <T suave>No hay entradas con eso.</T>}
      {meses.map((m) => <Seccion key={m} titulo={`${MESES[+m.slice(5) - 1][0].toUpperCase()}${MESES[+m.slice(5) - 1].slice(1)}${+m.slice(0, 4) === new Date().getFullYear() ? '' : ` ${m.slice(0, 4)}`}`}>
        {xs.filter((d) => diaDe(d.date).startsWith(m)).map((d) => (
          <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`${largo(diaDe(d.date))}, ${d.mood}`} onPress={() => router.push({ pathname: '/escribir', params: { id: d.id } })} style={({ pressed }) => ({ flexDirection: 'row', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.borde, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ alignItems: 'center', width: 44, gap: 4 }}><T tipo="titulo">{deClave(diaDe(d.date)).getDate()}</T>{sellados.has(d.id) ? <Sello t={34} /> : <Punto animo={d.mood} t={26} />}</View>
            <View style={{ flex: 1, gap: 4 }}><T tipo="lectura" numberOfLines={3} suave={d._cerrado || d.isLocked}>{d._cerrado ? 'Entrada cifrada en la web' : d.isLocked ? 'Entrada con candado' : d.content}</T><T tipo="nota">{d.mood}</T></View>
            {!!d.photos?.length && !d.isLocked && !d._cerrado && <Image source={d.photos[0]} style={{ width: 64, height: 64, borderRadius: 12 }} contentFit="cover" />}
          </Pressable>))}
      </Seccion>)}
    </Pantalla>
  )
}
