import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { borrar, cambiar, usar } from '@/lib/almacen'
import { clave } from '@/lib/fechas'
import { Mural, usarPiezas, usarSumar } from '@/ui/Album'
import { Boton, BotonIcono, Campo, Hoja, Pantalla, preguntar, Vacio } from '@/ui/piezas'

export default function UnCofre() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const x = usar((e) => e.cofres.find((c) => c.id === id))
  const { todas } = usarPiezas()
  const sumar = usarSumar(clave(), id)
  const [ajustes, setAjustes] = useState(false), [elige, setElige] = useState(false), [cuantas, setCuantas] = useState(40)
  const ps = useMemo(() => { const m = new Map(todas.map((p) => [p.id, p])); return (x?.piezas ?? []).flatMap((i) => m.get(i) ?? []) }, [todas, x?.piezas])
  const visibles = useMemo(() => todas.slice(0, cuantas), [todas, cuantas])
  if (!x) return <Pantalla volver titulo="Cofre"><Vacio texto="Este cofre ya no está." /></Pantalla>
  const alternar = (p: string) => cambiar('cofres', x.id, (c) => ({ piezas: c.piezas.includes(p) ? c.piezas.filter((z) => z !== p) : [p, ...c.piezas] }))
  return (
    <View style={{ flex: 1 }}>
      <Pantalla volver titulo={x.nombre} accion={<BotonIcono n="editar" nombre="Cambiar nombre o borrar" t={20} onPress={() => setAjustes(true)} />}>
        {ps.length ? <Mural ps={ps} /> : <Vacio texto="Todavía está vacío." />}
        {todas.length > 0 && <Boton clase="linea" icono="cofre" style={{ alignSelf: 'center' }} onPress={() => setElige(true)}>Elegir de mi álbum</Boton>}
        <View style={{ height: 60 }} />
        <Hoja abierta={ajustes} cerrar={() => setAjustes(false)} titulo="Este cofre">
          <Campo rotulo="Nombre" value={x.nombre} onChangeText={(t) => cambiar('cofres', x.id, { nombre: t })} maxLength={40} />
          <Boton onPress={() => setAjustes(false)}>Listo</Boton>
          <Boton clase="texto" onPress={() => preguntar('¿Borrar este cofre?', 'Lo que tiene adentro sigue en tu álbum, en su día.', 'Borrar cofre', () => { setAjustes(false); borrar('cofres', x.id); router.back() })}>Borrar cofre</Boton>
        </Hoja>
        <Hoja abierta={elige} cerrar={() => setElige(false)} titulo="Elegí qué va acá">
          <Mural ps={visibles} marcadas={x.piezas} onPress={(p) => alternar(p.id)} />
          {todas.length > cuantas && <Boton clase="texto" onPress={() => setCuantas(cuantas + 40)}>Ver más</Boton>}
          <Boton onPress={() => setElige(false)}>Listo</Boton>
        </Hoja>
      </Pantalla>
      {sumar.ui}
    </View>
  )
}
