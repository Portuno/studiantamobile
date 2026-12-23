import { useEffect, useRef, useState } from 'react'
import { AppState, ToastAndroid, View } from 'react-native'
import { router } from 'expo-router'
import { useIncomingShare } from 'expo-sharing'
import { cambiar, poner, usar, ver } from '@/lib/almacen'
import { cofreElegido, contarUso, cuandoCopio, pegarEnlace, publicarDestinos } from '@/lib/destinos'
import { buscarUrl } from '@/lib/enlaces'
import { clave } from '@/lib/fechas'
import { guardar, guardarEnlace } from '@/lib/medios'
import { Enviado } from './Enviado'
import { Boton, BotonIcono, decir, T } from './piezas'
import { Icono } from './Icono'
import { useTema } from './tema'

/** «Compartir → Studianta» desde cualquier app: entra al álbum de hoy al instante y pregunta qué interesa de eso. */
export function Recibir() {
  const { sharedPayloads, resolvedSharedPayloads, isResolving, error, clearSharedPayloads } = useIncomingShare()
  const ocupada = useRef(false)
  const [ids, setIds] = useState<string[]>([])
  const cofres = usar((e) => e.cofres)
  useEffect(() => publicarDestinos(cofres), [cofres])
  useEffect(() => {
    if (!sharedPayloads.length || ocupada.current) return
    const texto = sharedPayloads.every((p) => p.shareType === 'text' || p.shareType === 'url')
    // Un enlace no hace falta resolverlo; una foto o un video, sí.
    if (!texto && !error && (isResolving || !resolvedSharedPayloads.length)) return
    ocupada.current = true
    void (async () => {
      const cofre = cofreElegido(), nuevos: string[] = []
      try {
        if (texto) {
          const todo = sharedPayloads.map((p) => p.value).join('\n'), url = buscarUrl(todo)
          if (url) nuevos.push(guardarEnlace(url, clave()).id)
          else if (todo.trim()) { router.push({ pathname: '/escribir', params: { dia: clave(), texto: todo.trim().slice(0, 4000), ...(cofre ? { cofre } : {}) } }); return }
        } else for (const p of resolvedSharedPayloads) {
          const uri = p.contentUri, clase = p.contentType === 'image' ? 'foto' : p.contentType === 'video' ? 'video' : null
          if (uri && clase) try { nuevos.push((await guardar({ uri, clase, ancho: 0, alto: 0 }, clave())).id) } catch {}
        }
        if (!nuevos.length) return decir('Eso no se puede guardar', 'Studianta guarda enlaces, fotos, videos y textos.')
        if (cofre) cambiar('cofres', cofre, (x) => ({ piezas: [...nuevos, ...x.piezas] }))
        contarUso(cofre)
        router.navigate('/')
        setIds(nuevos)
      } finally { clearSharedPayloads(); ocupada.current = false }
    })()
  }, [sharedPayloads, resolvedSharedPayloads, isResolving, error])
  return <><Enviado ids={ids} cerrar={() => { setIds([]); ToastAndroid.show('Guardado en tu día', ToastAndroid.SHORT) }} /><Copiado ocupada={ids.length > 0} abrir={(id) => setIds([id])} /></>
}
/** Instagram y otras no dejan que Studianta aparezca en su propia fila: con «Copiar enlace» y volver acá, alcanza. */
function Copiado({ ocupada, abrir }: { ocupada: boolean; abrir: (id: string) => void }) {
  const c = useTema()
  const visto = usar((e) => e.ajustes.copiado ?? 0)
  const [hay, setHay] = useState(0)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    // Android deja mirar recién cuando la app está en primer plano del todo.
    const mirar = () => { clearTimeout(t); t = setTimeout(() => setHay(cuandoCopio()), 700) }
    mirar()
    const s = AppState.addEventListener('change', (x) => { if (x === 'active') mirar() })
    return () => { clearTimeout(t); s.remove() }
  }, [])
  if (ocupada || !hay || hay <= visto || Date.now() - hay > 10 * 60_000) return null
  const listo = () => poner({ ajustes: { ...ver().ajustes, copiado: hay } })
  return (
    <View style={{ position: 'absolute', left: 14, right: 14, bottom: 100, borderRadius: 22, padding: 12, paddingLeft: 18, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.papel, borderWidth: 1, borderColor: c.borde, boxShadow: '0 8px 24px rgba(74,35,62,0.22)' }}>
      <Icono n="enlace" t={20} color={c.rosaTinta} /><T style={{ flex: 1 }}>Copiaste un enlace</T>
      <Boton style={{ minHeight: 42, paddingHorizontal: 18 }} onPress={() => { const u = pegarEnlace(); listo(); if (u) abrir(guardarEnlace(u, clave()).id); else decir('No encontré un enlace en lo que copiaste') }}>Guardar</Boton>
      <BotonIcono n="cerrar" nombre="Ahora no" onPress={listo} />
    </View>
  )
}
