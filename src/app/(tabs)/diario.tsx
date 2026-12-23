import { memo, useMemo, useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { usar } from '@/lib/almacen'
import { IDEAS_COFRES, tapa, type Pieza } from '@/lib/album'
import { clave, deClave, DIAS, MESES } from '@/lib/fechas'
import type { Animo, Cofre } from '@/lib/tipos'
import { crearCofre, Foto, Mural, usarPiezas, usarSumar } from '@/ui/Album'
import { Punto } from '@/ui/Animos'
import { Icono } from '@/ui/Icono'
import { Boton, BotonIcono, Campo, Ficha, Fila, Hoja, Pantalla, T, toque, Vacio } from '@/ui/piezas'
import { Sello } from '@/ui/Sello'
import { ANIMOS, useTema } from '@/ui/tema'

const texto = (p: Pieza) => (p.clase === 'texto' ? (p.entrada.isLocked || p.entrada._cerrado ? '' : p.entrada.content) : `${p.recuerdo.nota ?? ''} ${p.recuerdo.titulo ?? ''} ${p.recuerdo.sitio ?? ''} ${p.recuerdo.ficha ? JSON.stringify(p.recuerdo.ficha) : ''}`).toLowerCase()
export default function Album() {
  const { todas, dias } = usarPiezas()
  const sellos = usar((e) => e.sellos), diario = usar((e) => e.diario)
  const [ver, setVer] = useState<'dias' | 'cofres'>('dias')
  const [busca, setBusca] = useState(false), [q, setQ] = useState(''), [an, setAn] = useState<Animo | null>(null)
  const sumar = usarSumar(clave())
  const animos = useMemo(() => new Map([...Object.entries(sellos)].flatMap(([k, id]) => { const d = diario.find((x) => x.id === id); return d ? [[k, d.mood] as const] : [] })), [sellos, diario])
  const lista = useMemo(() => {
    const b = q.trim().toLowerCase()
    const xs: [string, Pieza[]][] = !b && !an ? [...dias] : [...dias].map(([k, ps]) => [k, ps.filter((p) => (!an || animos.get(k) === an || (p.clase === 'texto' && p.entrada.mood === an)) && (!b || texto(p).includes(b)))] as [string, Pieza[]]).filter(([, ps]) => ps.length)
    return xs.sort((x, y) => y[0].localeCompare(x[0]))
  }, [dias, q, an, animos])
  return (
    <View style={{ flex: 1 }}>
      <Pantalla titulo="Tu álbum" sinScroll accion={ver === 'dias' && todas.length > 0 ? <BotonIcono n="buscar" nombre="Buscar en tu álbum" onPress={() => { setBusca(!busca); setQ(''); setAn(null) }} /> : undefined}
        fijo={<View style={{ gap: 12, paddingTop: 6, paddingBottom: 12 }}>
          <Fila><Ficha puesta={ver === 'dias'} onPress={() => setVer('dias')}>Días</Ficha><Ficha puesta={ver === 'cofres'} onPress={() => setVer('cofres')}>Cofres</Ficha></Fila>
          {busca && ver === 'dias' && <><Campo placeholder="Buscar en tu álbum" value={q} onChangeText={setQ} autoFocus /><Fila>{ANIMOS.map((a) => <Ficha key={a.id} puesta={an === a.id} onPress={() => setAn(an === a.id ? null : a.id)}>{a.id}</Ficha>)}</Fila></>}
        </View>}>
        {ver === 'cofres' ? <Cofres /> : (
          <FlatList data={lista} keyExtractor={(x) => x[0]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" initialNumToRender={4} windowSize={7} contentContainerStyle={{ paddingBottom: 170, gap: 30 }}
            renderItem={({ item: [k, ps] }) => <UnDia k={k} ps={ps} sellado={!!sellos[k]} animo={animos.get(k)} />}
            ListEmptyComponent={todas.length ? <T suave>No hay nada con eso.</T> : <Vacio texto="Acá queda tu vida, día por día: fotos, videos, canciones, lugares y lo que escribas. Es solo tuyo." boton="Guardar algo" onPress={sumar.abrir} />} />
        )}
      </Pantalla>
      {ver === 'dias' && todas.length > 0 && sumar.ui}
      {!(ver === 'dias' && todas.length > 0) && <View style={{ position: 'absolute' }}>{sumar.hoja}</View>}
    </View>
  )
}
const UnDia = memo(function UnDia({ k, ps, sellado, animo }: { k: string; ps: Pieza[]; sellado: boolean; animo?: Animo }) {
  const d = deClave(k)
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="header">
        <T tipo="titulo" style={{ fontSize: 27, lineHeight: 33 }}>{d.getDate()}</T>
        <View style={{ flex: 1 }}><T tipo="rotulo">{DIAS[d.getDay()]}</T><T tipo="nota">{MESES[d.getMonth()]}{d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}</T></View>
        {animo && <View accessible accessibilityLabel={`Te sentiste ${animo.toLowerCase()}`}><Punto animo={animo} t={28} /></View>}{sellado && <Sello t={34} />}
      </View>
      <Mural ps={ps} />
    </View>
  )
})
function Cofres() {
  const cofres = usar((e) => e.cofres)
  const { todas } = usarPiezas()
  const [nuevo, setNuevo] = useState(false), [nombre, setNombre] = useState('')
  const m = useMemo(() => new Map(todas.map((p) => [p.id, p])), [todas])
  const crear = (n: string) => { const x = crearCofre(n); setNuevo(false); setNombre(''); router.push(`/cofre/${x.id}` as any) }
  const ideas = IDEAS_COFRES.filter((n) => !cofres.some((x) => x.nombre === n)).slice(0, cofres.length ? 4 : 8)
  return (
    <>
      <FlatList data={cofres.filter((x) => !x._cerrado)} numColumns={2} keyExtractor={(x) => x.id} columnWrapperStyle={{ gap: 12 }} contentContainerStyle={{ gap: 18, paddingBottom: 170 }} showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <Tapa x={item} ps={item.piezas.flatMap((i) => m.get(i) ?? [])} />}
        ListHeaderComponent={cofres.length ? undefined : <T tipo="lectura" suave>Un cofre junta cosas de distintos días: salidas, looks, canciones, lo que quieras.</T>}
        ListFooterComponent={<View style={{ gap: 12 }}><Boton clase="linea" icono="mas" onPress={() => setNuevo(true)}>Nuevo cofre</Boton><Fila>{ideas.map((n) => <Ficha key={n} icono="cofre" onPress={() => crear(n)}>{n}</Ficha>)}</Fila></View>} />
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Nuevo cofre"><Campo placeholder="Nombre" value={nombre} onChangeText={setNombre} autoFocus maxLength={40} /><Boton apagado={!nombre.trim()} onPress={() => crear(nombre)}>Crear</Boton></Hoja>
    </>
  )
}
function Tapa({ x, ps }: { x: Cofre; ps: Pieza[] }) {
  const c = useTema()
  const fs = ps.flatMap((p) => tapa([p]) ?? []).slice(0, 3)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${x.nombre}, ${ps.length} guardados`} onPress={() => { toque(); router.push(`/cofre/${x.id}` as any) }} style={({ pressed }) => ({ flex: 1, maxWidth: '48.5%', gap: 8, opacity: pressed ? 0.75 : 1 })}>
      <View style={{ aspectRatio: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: c.papeles[x.color % c.papeles.length], flexDirection: 'row', gap: 3 }}>
        {!fs.length ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icono n="cofre" t={40} color={c.rosaTinta} g={1.2} /></View> : <>
          <Foto img={fs[0]} style={{ flex: 1.6, height: '100%' }} />
          {fs.length > 1 && <View style={{ flex: 1, gap: 3 }}>{fs.slice(1).map((f, i) => <Foto key={i} img={f} style={{ flex: 1, width: '100%' }} />)}</View>}</>}
      </View>
      <View><T tipo="sub" numberOfLines={1}>{x.nombre}</T><T tipo="nota">{ps.length === 1 ? '1 guardado' : `${ps.length} guardados`}</T></View>
    </Pressable>
  )
}
