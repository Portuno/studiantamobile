import { useEffect, useRef } from 'react'
import { ToastAndroid } from 'react-native'
import { router } from 'expo-router'
import { useIncomingShare } from 'expo-sharing'
import { buscarUrl } from '@/lib/enlaces'
import { clave } from '@/lib/fechas'
import { guardar, guardarEnlace } from '@/lib/medios'
import { decir } from './piezas'

/** «Compartir → Studianta» desde Spotify, Maps, la galería…: va derecho al álbum de hoy. */
export function Recibir() {
  const { sharedPayloads, resolvedSharedPayloads, isResolving, error, clearSharedPayloads } = useIncomingShare()
  const ocupada = useRef(false)
  useEffect(() => {
    if (!sharedPayloads.length || ocupada.current) return
    const texto = sharedPayloads.every((p) => p.shareType === 'text' || p.shareType === 'url')
    // Un enlace no hace falta resolverlo; una foto o un video, sí.
    if (!texto && !error && (isResolving || !resolvedSharedPayloads.length)) return
    ocupada.current = true
    void (async () => {
      let n = 0
      try {
        if (texto) {
          const todo = sharedPayloads.map((p) => p.value).join('\n'), url = buscarUrl(todo)
          if (url) { guardarEnlace(url, clave()); n = 1 }
          else if (todo.trim()) { router.push({ pathname: '/escribir', params: { dia: clave(), texto: todo.trim().slice(0, 4000) } }); return }
        } else for (const p of resolvedSharedPayloads) {
          const uri = p.contentUri, clase = p.contentType === 'image' ? 'foto' : p.contentType === 'video' ? 'video' : null
          if (uri && clase) try { await guardar({ uri, clase, ancho: 0, alto: 0 }, clave()); n++ } catch {}
        }
        if (n) { ToastAndroid.show(n === 1 ? 'Guardado en tu día' : `${n} guardados en tu día`, ToastAndroid.SHORT); router.navigate('/') }
        else decir('Eso no se puede guardar', 'Studianta guarda fotos, videos y enlaces.')
      } finally { clearSharedPayloads(); ocupada.current = false }
    })()
  }, [sharedPayloads, resolvedSharedPayloads, isResolving, error])
  return null
}
