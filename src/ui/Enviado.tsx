import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { cambiar, usar } from '@/lib/almacen'
import { imagenDe, deRecuerdo } from '@/lib/album'
import { pedirFicha } from '@/lib/fichas'
import { Foto, ICONO_ENLACE } from './Album'
import { Icono } from './Icono'
import { claseDeR, QueInteresa } from './LaFicha'
import { Boton, Ficha, Fila, Hoja, T } from './piezas'
import { useTema } from './tema'

/** Lo que acaba de llegar, ya guardado: qué le interesa y a qué cofre va. Cerrar la hoja también vale. */
export function Enviado({ ids, cerrar }: { ids: string[]; cerrar: () => void }) {
  const c = useTema()
  const recuerdos = usar((e) => e.recuerdos), cofres = usar((e) => e.cofres)
  const [q, setQ] = useState('')
  useEffect(() => { if (ids.length) setQ('') }, [ids])
  const xs = ids.flatMap((id) => recuerdos.find((r) => r.id === id) ?? []), r = xs[0], clase = r ? claseDeR(r) : 'enlace'
  const img = r && imagenDe(deRecuerdo(r))
  // Las fotos y los videos suyos no se mandan a leer si no lo pide. Una canción o un lugar ya dicen todo en la tarjeta.
  const sola = clase === 'enlace' || (clase === 'video' && r?.clase === 'enlace')
  const listo = () => { if (q.trim() || sola) xs.slice(0, q.trim() ? 5 : 1).forEach((x) => pedirFicha(x.id, q)); cerrar() }
  return (
    <Hoja abierta={ids.length > 0} cerrar={listo} titulo="Guardado">
      {r && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {img ? <Foto img={img} style={{ width: 64, height: 64, borderRadius: 14 }} /> : <View style={{ width: 64, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.hundido }}><Icono n={r.clase === 'enlace' ? ICONO_ENLACE[clase as keyof typeof ICONO_ENLACE] : r.clase === 'video' ? 'play' : 'foto'} t={24} color={c.rosaTinta} /></View>}
        <View style={{ flex: 1 }}><T tipo="rotulo" numberOfLines={2}>{r.titulo || (xs.length > 1 ? `${xs.length} guardados` : r.clase === 'enlace' ? r.sitio : r.clase === 'video' ? 'Tu video' : 'Tu foto')}</T>{r.clase === 'enlace' && !!r.titulo && <T tipo="nota">{r.sitio}</T>}</View>
      </View>}
      <QueInteresa clase={clase} valor={q} cambia={setQ} />
      {xs.length > 0 && <Fila>{cofres.filter((x) => !x._cerrado).slice(0, 6).map((x) => { const si = ids.every((i) => x.piezas.includes(i)); return <Ficha key={x.id} icono={si ? 'listo' : 'cofre'} puesta={si} onPress={() => cambiar('cofres', x.id, { piezas: si ? x.piezas.filter((p) => !ids.includes(p)) : [...ids.filter((i) => !x.piezas.includes(i)), ...x.piezas] })}>{x.nombre}</Ficha> })}</Fila>}
      <Boton onPress={listo}>{sola || q.trim() ? 'Armar la ficha' : 'Listo'}</Boton>
    </Hoja>
  )
}
