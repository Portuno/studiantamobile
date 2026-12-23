import { useState } from 'react'
import { Linking, Platform, Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Sharing from 'expo-sharing'
import { useVideoPlayer, VideoView } from 'expo-video'
import { borrar, cambiar, usar } from '@/lib/almacen'
import { formaDe, momento } from '@/lib/album'
import { claseDe } from '@/lib/enlaces'
import { clave, largo } from '@/lib/fechas'
import { usarMedio } from '@/lib/medios'
import { EnCofres, Foto, ICONO_ENLACE } from '@/ui/Album'
import { LaFicha } from '@/ui/LaFicha'
import { Mes } from '@/ui/Fecha'
import { Boton, BotonIcono, Campo, decir, Ficha, Fila, Hoja, Pantalla, preguntar, Subir, T, Vacio } from '@/ui/piezas'
import { useTema } from '@/ui/tema'

export default function UnRecuerdo() {
  const c = useTema()
  const { id } = useLocalSearchParams<{ id: string }>()
  const r = usar((e) => e.recuerdos.find((x) => x.id === id))
  const cofres = usar((e) => e.cofres)
  const [cofre, setCofre] = useState(false), [mes, setMes] = useState(false)
  const medio = usarMedio(r?.clase === 'video' ? r.video : r?.foto, r?.clase === 'video' ? r.rutaVideo : r?.rutaFoto)
  if (!r) return <Pantalla volver titulo="Recuerdo"><Vacio texto="Esto ya no está en tu álbum." /></Pantalla>
  const t = largo(r.dia)
  const abrirEnlace = () => { if (r.url && /^https?:/i.test(r.url)) Linking.openURL(r.url).catch(() => decir('No se pudo abrir el enlace')) }
  const compartir = async () => { try { if (r.url) return abrirEnlace(); if (medio) await Sharing.shareAsync(medio, { mimeType: r.clase === 'video' ? 'video/mp4' : 'image/jpeg' }) } catch { decir('No se pudo compartir') } }
  const forma = r.clase === 'enlace' ? formaDe(r) : Math.min(1.8, Math.max(0.4, r.forma || 1))
  return (
    <Subir style={{ justifyContent: 'flex-start' }}>
      <Pantalla volver titulo={t[0].toUpperCase() + t.slice(1)} accion={Platform.OS !== 'web' && r.clase !== 'enlace' && medio?.startsWith('file:') ? <BotonIcono n="compartir" nombre="Compartir" onPress={() => void compartir()} /> : undefined}>
        {r.clase === 'video' ? (medio ? <Reproductor key={medio} u={medio} forma={forma} /> : <Vacio texto="Este video está en el teléfono donde lo guardaste." />)
          : (r.foto || r.rutaFoto) && <Pressable disabled={!r.url} accessibilityRole={r.url ? 'link' : 'image'} accessibilityLabel={r.nota || r.titulo || 'Foto'} onPress={abrirEnlace}><Foto img={{ foto: r.foto, ruta: r.rutaFoto }} style={{ width: '100%', aspectRatio: 1 / forma, borderRadius: 22 }} /></Pressable>}
        {r.clase === 'enlace' && <View style={{ gap: 12 }}><T tipo="titulo">{r.ficha?.titulo || r.titulo || r.sitio}</T><Boton icono={ICONO_ENLACE[claseDe(r.url)]} clase="linea" onPress={abrirEnlace}>{`Abrir en ${r.sitio || 'el navegador'}`}</Boton></View>}
        <LaFicha r={r} />
        <Campo placeholder="Una nota" value={r.nota ?? ''} onChangeText={(v) => cambiar('recuerdos', r.id, { nota: v || undefined })} multiline maxLength={1000} />
        <Fila>
          {cofres.filter((x) => x.piezas.includes(r.id)).map((x) => <Ficha key={x.id} icono="cofre" onPress={() => router.push(`/cofre/${x.id}` as any)}>{x.nombre}</Ficha>)}
          <Ficha icono="mas" onPress={() => setCofre(true)}>Cofre</Ficha>
          <Ficha icono="calendario" onPress={() => setMes(true)}>Cambiar día</Ficha>
        </Fila>
        <Boton clase="texto" onPress={() => preguntar('¿Borrar del álbum?', r.clase === 'enlace' ? 'Se borra también de tus cofres.' : 'Se borra de Studianta y de tus cofres. En la galería del teléfono no se toca nada.', 'Borrar', () => { borrar('recuerdos', r.id); router.back() })}>Borrar</Boton>
        <EnCofres id={r.id} abierta={cofre} cerrar={() => setCofre(false)} />
        <Hoja abierta={mes} cerrar={() => setMes(false)} titulo="¿De qué día es?"><Mes valor={r.dia} elegir={(k) => { if (k > clave()) return decir('Ese día todavía no llegó'); cambiar('recuerdos', r.id, { dia: k, creado: momento(k) }); setMes(false) }} /></Hoja>
      </Pantalla>
    </Subir>
  )
}
function Reproductor({ u, forma }: { u: string; forma: number }) {
  const p = useVideoPlayer(u, (x) => { x.loop = true; x.play() })
  return <VideoView player={p} nativeControls contentFit="contain" style={{ width: '100%', aspectRatio: 1 / forma, borderRadius: 22, backgroundColor: '#1B0F18' }} />
}
